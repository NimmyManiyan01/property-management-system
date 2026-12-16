package com.kaizen.pma.modules.agent;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import static com.kaizen.pma.modules.agent.AgentModels.*;
import static com.kaizen.pma.modules.agent.AgentErrors.*;

@Service
class PortfolioService {
    private final AgentStore store;
    private final boolean crm;

    PortfolioService(AgentStore store, @Value("${kaizen.demo.crm-enabled:true}") boolean crm) {
        this.store = store;
        this.crm = crm;
    }

    Me me(String actor) {
        return new Me(store.broker(actor), store.licences(actor), crm);
    }

    List<Broker> brokers(String actor) {
        store.broker(actor);
        return store.jdbc().sql("""
            select * from pa_broker where verified and licence_expires>=current_date order by display_name
            """).query(Broker.class).list();
    }

    @Transactional
    Licence submitLicence(String actor, Market market, LicenceInput input) {
        store.broker(actor);
        try {
            store.jdbc().sql("""
                insert into pa_market_licence(username,market,licence_no,expires_on) values(:actor,:market,:no,:expiry)
                on conflict(username,market) do update
                set licence_no=excluded.licence_no, expires_on=excluded.expires_on, checked_on=null, verified=false
                """).param("actor", actor).param("market", market.name()).param("no", input.licenceNo().strip())
                .param("expiry", input.expiresOn()).update();
        } catch (DuplicateKeyException ex) {
            throw conflict("Licence reference already exists in this market.");
        }
        updateDirectoryLicence(actor, market);
        return store.licences(actor).stream().filter(item -> item.market() == market).findFirst().orElseThrow();
    }

    @Transactional
    Licence verifyDemoLicence(String username, Market market) {
        if (store.jdbc().sql("""
                update pa_market_licence l set verified=true,checked_on=current_date
                 where l.username=:username and l.market=:market and l.expires_on>=current_date
                   and exists(select 1 from pa_broker b where b.username=l.username and company_id='kaizen-demo')
                """).param("username", username).param("market", market.name()).update() == 0) throw missing();
        updateDirectoryLicence(username, market);
        return store.licences(username).stream().filter(item -> item.market() == market).findFirst().orElseThrow();
    }

    private void updateDirectoryLicence(String username, Market market) {
        store.jdbc().sql("""
            update pa_broker b set licence_no=l.licence_no,licence_expires=l.expires_on,
                   licence_checked=l.checked_on,verified=l.verified
              from pa_market_licence l where b.username=l.username and b.market=l.market
                and b.username=:user and b.market=:market
            """).param("user", username).param("market", market.name()).update();
    }

    @Transactional
    Property create(String actor, PropertyInput input) {
        store.requireLicence(actor, input.market());
        UUID id = UUID.randomUUID();
        String prefix = input.market() == Market.QATAR ? "QAT" : "UAE";
        // Local adapter supplies the demo owner. The shared property service resolves the selected owner in Kaizen.
        store.jdbc().sql("""
            insert into pa_property(id,code,company_id,agent_username,owner_username,name,district,market,type,
                                    purpose,latitude,longitude,address)
            select :id,:code,b.company_id,b.username,'owner',:name,:district,:market,:type,
                   :purpose,:lat,:lng,:address from pa_broker b where b.username=:actor
            """).param("id", id).param("code", prefix + "-" + id.toString().toUpperCase(java.util.Locale.ROOT))
            .param("name", input.name().strip()).param("district", input.district().strip())
            .param("market", input.market().name()).param("type", input.type().name()).param("purpose", input.purpose().name())
            .param("lat", input.latitude()).param("lng", input.longitude()).param("address", input.address().strip())
            .param("actor", actor).update();
        store.audit(id, id, actor, "PROPERTY_DRAFT_CREATED");
        return store.property(actor, id);
    }

    @Transactional
    Unit createUnit(String actor, UUID propertyId, UnitInput input) {
        Property property = store.property(actor, propertyId);
        if (property.purpose() != Purpose.RENT) throw invalid("This workspace creates unit records for rental properties.");
        store.requireLicence(actor, property.market());
        UUID id = UUID.randomUUID();
        try {
            store.jdbc().sql("""
                insert into pa_unit(id,property_id,label,beds,area_sqm,monthly_rent,occupancy,vacant_since)
                values(:id,:property,:label,:beds,:area,:rent,'VACANT',current_date)
                """).param("id", id).param("property", propertyId).param("label", input.label().strip())
                .param("beds", input.beds()).param("area", input.areaSqm()).param("rent", input.monthlyRent()).update();
        } catch (DuplicateKeyException ex) {
            throw conflict("A unit with this label already exists on the property.");
        }
        store.audit(propertyId, id, actor, "UNIT_CREATED");
        return store.unit(propertyId, id, false);
    }

    @Transactional
    Unit readiness(String actor, UUID propertyId, UUID id, ReadinessInput input) {
        store.property(actor, propertyId);
        Unit unit = store.unit(propertyId, id, true);
        if (!unit.occupancy().equals("VACANT")) throw conflict("Only vacant units have an editable readiness checklist.");
        if (unit.version() != input.version()) throw conflict("Checklist changed. Reload the latest values.");
        if (!(input.cleaning() && input.mep() && input.inspection()) && store.jdbc().sql("""
                select exists(select 1 from pa_work where unit_id=:unit
                  and ((kind='LISTING' and status='PUBLISHED') or (kind='OFFER' and status='ACCEPTED')))
                """).param("unit", id).query(Boolean.class).single()) {
            throw conflict("Withdraw the listing or have the owner release the offer before changing readiness.");
        }
        store.jdbc().sql("""
            update pa_unit set cleaning=:clean,mep=:mep,inspection=:inspection,version=version+1 where id=:id
            """).param("clean", input.cleaning()).param("mep", input.mep()).param("inspection", input.inspection())
            .param("id", id).update();
        store.audit(propertyId, id, actor, "READINESS_UPDATED");
        return store.unit(propertyId, id, false);
    }

    @Transactional
    void save(String actor, UUID propertyId, boolean saved) {
        store.property(actor, propertyId);
        String statement = saved
            ? "insert into pa_saved_property(username,property_id) values(:actor,:id) on conflict do nothing"
            : "delete from pa_saved_property where username=:actor and property_id=:id";
        store.jdbc().sql(statement).param("actor", actor).param("id", propertyId).update();
    }

    Dashboard dashboard(String actor) {
        var properties = store.properties(actor);
        var work = store.work(actor);
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        var pipeline = work.stream().filter(row -> Set.of(Kind.ENQUIRY, Kind.VIEWING, Kind.OFFER).contains(row.kind()))
            .filter(row -> !Set.of("CLOSED","LOST","CANCELLED","REJECTED","RELEASED").contains(row.status())).toList();
        return new Dashboard(properties.size(), properties.stream().mapToInt(Property::totalUnits).sum(),
            properties.stream().mapToInt(Property::occupiedUnits).sum(),
            properties.stream().mapToInt(Property::availableUnits).sum(),
            (int) work.stream().filter(row -> row.kind()==Kind.MANDATE && row.status().equals("ACTIVE")
                && row.dueOn()!=null && !row.dueOn().isBefore(today)).count(),
            (int) pipeline.stream().filter(row -> row.kind()==Kind.ENQUIRY).count(),
            (int) work.stream().filter(row -> row.kind()==Kind.LEASE && row.status().equals("ACTIVE")
                && row.dueOn()!=null && !row.dueOn().isBefore(today) && !row.dueOn().isAfter(today.plusDays(30))).count(),
            pipeline.stream().limit(6).toList(),
            work.stream().filter(row -> row.kind()==Kind.WORK_ORDER).limit(6).toList());
    }

    List<Notice> notices(String actor) {
        return store.jdbc().sql("""
            select w.id as work_id,w.version,w.title,w.kind,w.due_on,
                   exists(select 1 from pa_notification_read n
                          where n.username=:user and n.work_id=w.id and n.version=w.version) as read
              from pa_work w join pa_property p on p.id=w.property_id
             where p.agent_username=:user and w.due_on<=current_date+30
               and w.status not in ('CLOSED','LOST','CANCELLED','REJECTED','WITHDRAWN','RELEASED','COMPLETED')
             order by w.due_on,w.title
            """).param("user", actor).query(Notice.class).list();
    }

    void markRead(String actor, UUID id, int version) {
        Work row = store.workForAgent(actor, id);
        if (version != row.version()) throw conflict("Notification changed. Reload the latest version.");
        store.jdbc().sql("""
            insert into pa_notification_read(username,work_id,version) values(:actor,:id,:version) on conflict do nothing
            """).param("actor", actor).param("id", id).param("version", version).update();
    }
}
