package com.kaizen.pma.modules.agent;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.UUID;
import static com.kaizen.pma.modules.agent.AgentModels.*;
import static com.kaizen.pma.modules.agent.AgentErrors.*;

@Repository
class AgentStore {
    static final String PROPERTY_COLUMNS = """
        select p.id,p.code,p.name,p.district,p.market,p.type,p.purpose,p.latitude,p.longitude,p.address,
               case p.market when 'QATAR' then 'QAR' else 'AED' end as currency,
               count(u.id)::int as total_units,
               count(u.id) filter (where u.occupancy='OCCUPIED')::int as occupied_units,
               count(u.id) filter (where u.occupancy='VACANT')::int as available_units,
               min(u.monthly_rent) filter (where u.occupancy='VACANT') as starting_rent,
               exists(select 1 from pa_saved_property s where s.username=:user and s.property_id=p.id) as saved
          from pa_property p left join pa_unit u on u.property_id=p.id
        """;
    static final String WORK_COLUMNS = """
        select w.*,p.name as property_name,case p.market when 'QATAR' then 'QAR' else 'AED' end as currency
          from pa_work w join pa_property p on p.id=w.property_id
        """;
    private static final String ASSIGNED = """
        p.agent_username=:user and p.company_id=(select company_id from pa_broker where username=:user)
        """;
    private final JdbcClient db;

    AgentStore(JdbcClient db) {
        this.db = db;
    }

    JdbcClient jdbc() {
        return db;
    }

    Broker broker(String username) {
        return db.sql("select * from pa_broker where username=:user").param("user", username)
            .query(Broker.class).optional().orElseThrow(AgentErrors::missing);
    }

    List<Licence> licences(String username) {
        return db.sql("select * from pa_market_licence where username=:user order by market")
            .param("user", username).query(Licence.class).list();
    }

    void requireLicence(String user, Market market) {
        boolean valid = db.sql("""
            select exists(select 1 from pa_market_licence
              where username=:user and market=:market and verified and expires_on>=current_date)
            """).param("user", user).param("market", market.name()).query(Boolean.class).single();
        if (!valid) throw forbidden("A verified, current licence is required for this market.");
    }

    List<Property> properties(String user) {
        return db.sql(PROPERTY_COLUMNS + " where " + ASSIGNED + " group by p.id order by p.market,p.name")
            .param("user", user).query(Property.class).list();
    }

    Property property(String user, UUID id) {
        return db.sql(PROPERTY_COLUMNS + " where " + ASSIGNED + " and p.id=:id group by p.id")
            .param("user", user).param("id", id).query(Property.class).optional().orElseThrow(AgentErrors::missing);
    }

    List<Unit> units(UUID propertyId) {
        return db.sql("select * from pa_unit where property_id=:id order by label")
            .param("id", propertyId).query(Unit.class).list();
    }

    List<Unit> units(String user) {
        return db.sql("select u.* from pa_unit u join pa_property p on p.id=u.property_id where " + ASSIGNED
                + " order by p.name,u.label")
            .param("user", user).query(Unit.class).list();
    }

    Unit unit(UUID propertyId, UUID unitId, boolean lock) {
        String suffix = lock ? " for update" : "";
        return db.sql("select * from pa_unit where property_id=:property and id=:unit" + suffix)
            .param("property", propertyId).param("unit", unitId).query(Unit.class).optional().orElseThrow(AgentErrors::missing);
    }

    List<Work> work(String user) {
        return db.sql(WORK_COLUMNS + " where " + ASSIGNED + " order by w.updated_at desc,w.id")
            .param("user", user).query(Work.class).list();
    }

    Work workForAgent(String user, UUID id) {
        return db.sql(WORK_COLUMNS + " where " + ASSIGNED + " and w.id=:id")
            .param("user", user).param("id", id).query(Work.class).optional().orElseThrow(AgentErrors::missing);
    }

    MaintenanceWorkOrderRow maintenanceWorkOrder(String user, UUID id) {
        return db.sql(MAINTENANCE_COLUMNS + " where " + ASSIGNED + " and w.id=:id and w.kind='WORK_ORDER'")
            .param("user", user).param("id", id).query(MaintenanceWorkOrderRow.class)
            .optional().orElseThrow(AgentErrors::missing);
    }

    MaintenanceWorkOrderRow maintenanceWorkOrderForReviewer(String actor, boolean owner, UUID id) {
        String condition = owner ? " and p.owner_username=:actor" : "";
        var query = db.sql(MAINTENANCE_COLUMNS + " where p.company_id='kaizen-demo' and w.id=:id and w.kind='WORK_ORDER'" + condition)
            .param("id", id);
        if (owner) query.param("actor", actor);
        return query.query(MaintenanceWorkOrderRow.class).optional().orElseThrow(AgentErrors::missing);
    }

    List<MaintenanceWorkOrderRow> pendingMaintenance(String actor, boolean owner) {
        String condition = owner ? " and p.owner_username=:actor" : "";
        var query = db.sql(MAINTENANCE_COLUMNS + " where p.company_id='kaizen-demo' and w.kind='WORK_ORDER'"
                + " and (coalesce(wo.approval_status,'NOT_REQUESTED')='PENDING_OWNER'"
                + " or coalesce(wo.closure_status,'NOT_REQUESTED')='PENDING_OWNER')" + condition
                + " order by wo.updated_at desc,w.updated_at desc,w.id");
        if (owner) query.param("actor", actor);
        return query.query(MaintenanceWorkOrderRow.class).list();
    }

    List<MaintenanceEvent> maintenanceEvents(UUID workId) {
        return db.sql("""
            select actor,event_type,note,created_at
            from pa_work_order_event where work_id=:id order by created_at desc,id desc
            """).param("id", workId).query(MaintenanceEvent.class).list();
    }

    Vendor vendor(UUID id) {
        return db.sql("select id,name,company,trade,phone,email,rating,verified from tn_vendor where id=:id")
            .param("id", id).query(Vendor.class).optional().orElseThrow(AgentErrors::missing);
    }

    Work workForReviewer(String actor, boolean owner, UUID id) {
        String condition = owner ? " and p.owner_username=:actor" : "";
        var query = db.sql(WORK_COLUMNS + " where p.company_id='kaizen-demo' and w.id=:id" + condition)
            .param("id", id);
        if (owner) query.param("actor", actor);
        return query.query(Work.class).optional().orElseThrow(AgentErrors::missing);
    }

    void audit(UUID property, UUID target, String actor, String action) {
        db.sql("insert into pa_audit(property_id,target_id,actor,action) values(:property,:target,:actor,:action)")
            .param("property", property).param("target", target).param("actor", actor).param("action", action).update();
    }

    private static final String MAINTENANCE_COLUMNS = """
        select w.id as work_id,w.title,p.name as property_name,
               case p.market when 'QATAR' then 'QAR' else 'AED' end as currency,
               w.status as work_status,w.version,wo.vendor_id,
               v.name as vendor_name,v.company as vendor_company,v.trade as vendor_trade,
               v.phone as vendor_phone,v.email as vendor_email,v.rating as vendor_rating,
               v.verified as vendor_verified,wo.quote_amount,coalesce(wo.sla_due_on,w.due_on) as sla_due_on,
               coalesce(wo.approval_status,'NOT_REQUESTED') as approval_status,
               coalesce(wo.assignment_status,'UNASSIGNED') as assignment_status,
               coalesce(wo.closure_status,'NOT_REQUESTED') as closure_status,
               coalesce(wo.proposal_note,'') as proposal_note,coalesce(wo.owner_note,'') as owner_note,
               coalesce(wo.closure_note,'') as closure_note,wo.approved_by,wo.approved_at,wo.assigned_at,
               wo.closed_by,wo.closed_at
          from pa_work w join pa_property p on p.id=w.property_id
          left join pa_work_order wo on wo.work_id=w.id
          left join tn_vendor v on v.id=wo.vendor_id
        """;
}
