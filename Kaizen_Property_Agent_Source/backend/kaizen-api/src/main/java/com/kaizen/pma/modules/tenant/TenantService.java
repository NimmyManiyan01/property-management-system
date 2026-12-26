package com.kaizen.pma.modules.tenant;

import static com.kaizen.pma.modules.tenant.TenantModels.*;

import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.multipart.MultipartFile;

@Service
@Profile("demo")
class TenantService {
    private static final String TICKETS = """
        select t.id,t.title,t.category,t.description,t.status,t.created_at,
               v.id as vendor_id,v.name as vendor_name,v.company as vendor_company,v.trade as vendor_trade,
               v.phone as vendor_phone,v.email as vendor_email,v.rating as vendor_rating,v.verified as vendor_verified,
               t.scheduled_for,t.resolved_at,
               (select count(*)::int from tn_ticket_attachment a where a.ticket_id=t.id) as attachment_count
        from tn_ticket t join tn_lease l on l.id=t.lease_id left join tn_vendor v on v.id=t.vendor_id
        where l.username=:user order by t.created_at desc,t.title
        """;
    private final JdbcClient db;

    TenantService(JdbcClient db) {
        this.db = db;
    }

    @Transactional(readOnly = true)
    public Overview overview(String user) {
        TenantProfile profile = db.sql("select display_name,email from tn_profile where username=:user")
            .param("user",user).query(TenantProfile.class).optional().orElseThrow(TenantService::missing);
        Lease lease = activeLease(user);
        return new Overview(profile, lease,
            owned("select d.id,d.title from tn_document d join tn_lease l on l.id=d.lease_id where l.username=:user order by d.title",
                user, Document.class),
            owned(TICKETS,user,Ticket.class),
            owned("""
                select w.id as work_id,w.title,p.name as property_name,u.label as unit,w.status,
                       v.name as vendor_name,v.company as vendor_company,v.trade as vendor_trade,
                       v.phone as vendor_phone,v.email as vendor_email,v.rating as vendor_rating,
                       v.verified as vendor_verified,wo.sla_due_on,wo.assigned_at
                from pa_work w join pa_property p on p.id=w.property_id
                join pa_unit u on u.id=w.unit_id
                join pa_work_order wo on wo.work_id=w.id
                join tn_vendor v on v.id=wo.vendor_id
                join tn_lease l on l.property_code=p.code and l.unit=u.label
                where l.username=:user and l.status='ACTIVE' and w.kind='WORK_ORDER'
                  and wo.approval_status='APPROVED'
                  and wo.assignment_status in ('ASSIGNED','IN_PROGRESS','AWAITING_CLOSURE','CLOSED')
                order by wo.assigned_at desc,w.updated_at desc
                """,user,MaintenanceAssignment.class),
            owned("""
                select c.id,c.room,c.observation,c.response from tn_condition c
                join tn_lease l on l.id=c.lease_id where l.username=:user order by c.room
                """,user,Condition.class),
            owned("select id,title,message,seen from tn_notice where username=:user order by created_at desc,id",user,TenantNotice.class),
            owned("""
                select r.id,r.listing_id,p.title,p.code,
                       case when r.status='HELD' and r.expires_at<=now() then 'EXPIRED' else r.status end as status,r.expires_at,
                       exists(select 1 from tn_application a where a.reservation_id=r.id) as application_submitted
                from tn_reservation r join tn_listing p on p.id=r.listing_id
                where r.username=:user order by r.expires_at desc,r.id
                """,user,Reservation.class),
            owned("select id,label,latitude,longitude from tn_reference where username=:user order by label",user,Reference.class),
            owned("""
                select f.id,f.rating,f.comment,f.created_at from tn_feedback f join tn_lease l on l.id=f.lease_id
                where l.username=:user order by f.created_at desc
                """,user,Feedback.class),
            owned("""
                select id,event_type,event_at,status,note from tn_lifecycle_event
                where username=:user order by event_at,id
                """,user,LifecycleEvent.class),
            contactRequests(user),viewings(user));
    }

    @Transactional
    TenantProfile updateProfile(String user, ProfileInput input) {
        expectRow(db.sql("update tn_profile set display_name=:name,email=:email where username=:user")
            .param("user",user).param("name",input.displayName().trim()).param("email",input.email().trim().toLowerCase()).update());
        return db.sql("select display_name,email from tn_profile where username=:user")
            .param("user",user).query(TenantProfile.class).single();
    }

    private List<ContactRequest> contactRequests(String user) {
        return db.sql("""
            select c.id,c.recipient_type,coalesce(b.display_name,initcap(c.recipient_username)) as recipient_name,
                   c.category,c.subject,c.message,c.urgency,c.status,c.ticket_id,c.created_at
            from tn_contact_request c left join pa_broker b on b.username=c.recipient_username
            where c.tenant_username=:user order by c.created_at desc,c.id
            """).param("user",user).query(ContactRequest.class).list();
    }

    List<ViewingRequest> viewings(String user) {
        return db.sql("""
            select r.id,r.listing_id,p.title as listing_title,p.code as listing_code,b.name as broker_name,
                   r.preferred_date,r.preferred_window,r.note,r.status,r.created_at
            from tn_viewing_request r join tn_listing p on p.id=r.listing_id
            join tn_broker b on b.id=p.broker_id
            where r.username=:user order by r.created_at desc,r.id
            """).param("user",user).query(ViewingRequest.class).list();
    }

    private <T> List<T> owned(String sql, String user, Class<T> type) {
        return db.sql(sql).param("user",user).query(type).list();
    }

    Lease activeLease(String user) {
        return db.sql("""
            select id,property_code,residence,unit,contract,currency,monthly_rent,start_on,end_on,status
            from tn_lease where username=:user and status='ACTIVE'
            """).param("user",user).query(Lease.class).optional().orElse(null);
    }

    private Lease requireLease(String user) {
        Lease lease = activeLease(user);
        if (lease == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,"An active tenancy is required for this action.");
        }
        return lease;
    }

    List<Listing> listings(String user) {
        return owned("""
            select p.id,p.code,p.title,p.area,p.beds,p.currency,p.rent,p.latitude,p.longitude,p.amenities,b.name as broker_name,
                   exists (select 1 from tn_saved s where s.username=:user and s.listing_id=p.id) as saved,
                   exists (select 1 from tn_reservation r where r.listing_id=p.id and r.status='HELD' and r.expires_at>now()) as held
            from tn_listing p join tn_broker b on b.id=p.broker_id where p.published order by p.currency,p.rent
            """,user,Listing.class);
    }

    List<TenantBroker> brokers() {
        return db.sql("select id,name,agency,license,market from tn_broker order by market,name").query(TenantBroker.class).list();
    }

    Statement statement(String user, int year, Integer month) {
        Lease lease = requireLease(user);
        LocalDate start = LocalDate.of(year,month == null ? 1 : month,1);
        LocalDate end = month == null ? start.plusYears(1) : start.plusMonths(1);
        BigDecimal opening = db.sql("""
            select coalesce(sum(case kind when 'CHARGE' then amount else -amount end),0)
            from tn_posting where lease_id=:id and posted_on<:start
            """).param("id",lease.id()).param("start",start).query(BigDecimal.class).single();
        List<Entry> entries = db.sql("""
            select posted_on,description,kind,amount from tn_posting
            where lease_id=:id and posted_on>=:start and posted_on<:end order by posted_on,kind,id
            """).param("id",lease.id()).param("start",start).param("end",end).query(Entry.class).list();
        BigDecimal charged = sum(entries,"CHARGE");
        BigDecimal paid = sum(entries,"PAYMENT");
        return new Statement(lease.currency(),opening,charged,paid,opening.add(charged).subtract(paid),entries);
    }

    private BigDecimal sum(List<Entry> entries, String kind) {
        return entries.stream().filter(entry -> entry.kind().equals(kind)).map(Entry::amount)
            .reduce(BigDecimal.ZERO,BigDecimal::add);
    }

    DocumentContent document(String user, UUID id) {
        return db.sql("""
            select d.title,d.body from tn_document d join tn_lease l on l.id=d.lease_id
            where d.id=:id and l.username=:user
            """).param("user",user).param("id",id).query(DocumentContent.class).optional().orElseThrow(TenantService::missing);
    }

    @Transactional
    public void save(String user, UUID id, boolean saved) {
        if (saved) {
            requireListing(id,false);
            db.sql("insert into tn_saved values (:user,:id) on conflict do nothing").param("user",user).param("id",id).update();
        } else {
            db.sql("delete from tn_saved where username=:user and listing_id=:id").param("user",user).param("id",id).update();
        }
    }

    private void requireListing(UUID id, boolean lock) {
        db.sql("select id from tn_listing where id=:id and published" + (lock ? " for update" : ""))
            .param("id",id).query(UUID.class).optional().orElseThrow(TenantService::missing);
    }

    @Transactional
    public void reserve(String user, UUID listing) {
        requireListing(listing,true);
        db.sql("""
            update tn_reservation set status='EXPIRED' where listing_id=:id and status='HELD' and expires_at<=now()
            """).param("id",listing).update();
        var existing = db.sql("""
            select username from tn_reservation where listing_id=:id and status='HELD'
            """).param("id",listing).query(String.class).optional();
        if (existing.isPresent()) {
            if (existing.get().equals(user)) return;
            throw new ResponseStatusException(HttpStatus.CONFLICT,"This unit is already on hold.");
        }
        db.sql("""
            insert into tn_reservation(username,listing_id,expires_at,status)
            values (:user,:id,now()+interval '48 hours','HELD')
            """).param("user",user).param("id",listing).update();
        notify(user,"Reservation hold created","Your 48-hour hold secures time to apply. Lease activation is a separate process.");
    }

    @Transactional
    public void applyForLease(String user, UUID reservation) {
        db.sql("""
            select id from tn_reservation where id=:id and username=:user
               and status='HELD' and expires_at>now() for update
            """).param("user",user).param("id",reservation).query(UUID.class).optional()
            .orElseThrow(TenantService::missing);
        int submitted = db.sql("""
            insert into tn_application(reservation_id) values (:id) on conflict do nothing
            """).param("id",reservation).update();
        if (submitted > 0) {
            notify(user,"Lease application submitted","The leasing team must review your application and confirm the contract and deposit.");
        }
    }

    void cancel(String user, UUID id) {
        expectRow(db.sql("""
            update tn_reservation set status='CANCELLED'
            where id=:id and username=:user and status='HELD' and expires_at>now()
            """).param("user",user).param("id",id).update());
    }

    @Transactional
    void requestViewing(String user, ViewingInput input) {
        db.sql("select id from tn_listing where id=:id and published")
            .param("id",input.listingId()).query(UUID.class).optional().orElseThrow(TenantService::missing);
        db.sql("""
            insert into tn_viewing_request(username,listing_id,preferred_date,preferred_window,note)
            values(:user,:listing,:date,:window,:note)
            """).param("user",user).param("listing",input.listingId()).param("date",input.preferredDate())
            .param("window",input.preferredWindow().name()).param("note",input.note()==null?"":input.note().trim()).update();
        notify(user,"Viewing request submitted","The listing agent will review your preferred viewing time.");
    }

    @Transactional
    void cancelViewing(String user, UUID id) {
        expectRow(db.sql("""
            update tn_viewing_request set status='CANCELLED',updated_at=now()
            where id=:id and username=:user and status='REQUESTED'
            """).param("id",id).param("user",user).update());
        notify(user,"Viewing request cancelled","Your viewing request has been cancelled.");
    }

    @Transactional
    public void ticket(String user, TicketInput input) {
        UUID lease = requireLease(user).id();
        db.sql("""
            insert into tn_ticket(lease_id,title,category,description,status)
            values (:lease,:title,:category,:description,'OPEN')
            """).param("lease",lease).param("title",input.title().trim()).param("category",input.category().name())
            .param("description",input.description().trim()).update();
        notify(user,"Maintenance request received","Track your ticket while the owner arranges service.");
    }

    @Transactional
    public void confirm(String user, UUID id) {
        expectRow(db.sql("""
            update tn_ticket t set status='TENANT_CONFIRMED' from tn_lease l
            where t.id=:id and t.lease_id=l.id and l.username=:user and t.status='AWAITING_TENANT'
            """).param("user",user).param("id",id).update());
        notify(user,"Work confirmed","Your confirmation is recorded. Final closure belongs to the owner.");
    }

    @Transactional
    public void contact(String user, ContactRequestInput input) {
        Lease lease=requireLease(user);
        String recipient=db.sql("""
            select case when :type='PROPERTY_AGENT' then p.agent_username else p.owner_username end
            from pa_property p join tn_lease l on l.property_code=p.code
            where l.id=:lease
            """).param("type",input.recipientType().name()).param("lease",lease.id()).query(String.class)
            .optional().orElseThrow(TenantService::missing);
        if(input.ticketId()!=null) {
            db.sql("select id from tn_ticket where id=:ticket and lease_id=:lease")
                .param("ticket",input.ticketId()).param("lease",lease.id()).query(UUID.class).optional().orElseThrow(TenantService::missing);
        }
        db.sql("""
            insert into tn_contact_request(tenant_username,lease_id,ticket_id,recipient_type,recipient_username,category,subject,message,urgency)
            values(:user,:lease,:ticket,:type,:recipient,:category,:subject,:message,:urgency)
            """).param("user",user).param("lease",lease.id()).param("ticket",input.ticketId())
            .param("type",input.recipientType().name()).param("recipient",recipient).param("category",input.category().name())
            .param("subject",input.subject().trim()).param("message",input.message().trim()).param("urgency",input.urgency().name()).update();
        notify(user,"Message routed to the property team","Your request was delivered to the selected property contact and is now being tracked.");
    }

    @Transactional(readOnly = true)
    public List<Attachment> attachments(String user, UUID ticketId) {
        requireTicket(user,ticketId);
        return db.sql("""
            select a.id,a.file_name,a.content_type,a.size_bytes,a.uploaded_at
            from tn_ticket_attachment a join tn_ticket t on t.id=a.ticket_id
            join tn_lease l on l.id=t.lease_id
            where a.ticket_id=:ticket and l.username=:user
            order by a.uploaded_at desc,a.id
            """).param("user",user).param("ticket",ticketId).query(Attachment.class).list();
    }

    @Transactional
    public void attachment(String user, UUID ticketId, MultipartFile file) {
        requireTicket(user,ticketId);
        if (file == null || file.isEmpty()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Choose an image to upload.");
        String contentType=file.getContentType()==null?"":file.getContentType().toLowerCase();
        if (!List.of("image/jpeg","image/png","image/webp").contains(contentType)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Only JPG, PNG and WebP images are supported.");
        }
        if (file.getSize()>10*1024*1024) throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE,"Images must be 10 MB or smaller.");
        String fileName=file.getOriginalFilename()==null?"maintenance-photo":file.getOriginalFilename().replaceAll("[^a-zA-Z0-9._-]","_");
        try {
            db.sql("""
                insert into tn_ticket_attachment(ticket_id,file_name,content_type,size_bytes,content,uploaded_by)
                values (:ticket,:name,:type,:size,:content,:user)
                """).param("ticket",ticketId).param("name",fileName).param("type",contentType)
                .param("size",file.getSize()).param("content",file.getBytes()).param("user",user).update();
        } catch (IOException error) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,"The maintenance image could not be stored.",error);
        }
        notify(user,"Maintenance evidence uploaded","Your maintenance photo is attached to the service request.");
    }

    @Transactional(readOnly = true)
    public AttachmentContent attachment(String user, UUID ticketId, UUID attachmentId) {
        requireTicket(user,ticketId);
        return db.sql("""
            select a.file_name,a.content_type,a.content from tn_ticket_attachment a
            join tn_ticket t on t.id=a.ticket_id join tn_lease l on l.id=t.lease_id
            where a.id=:attachment and a.ticket_id=:ticket and l.username=:user
            """).param("user",user).param("ticket",ticketId).param("attachment",attachmentId)
            .query(AttachmentContent.class).optional().orElseThrow(TenantService::missing);
    }

    private void requireTicket(String user, UUID ticketId) {
        db.sql("""
            select t.id from tn_ticket t join tn_lease l on l.id=t.lease_id
            where t.id=:ticket and l.username=:user
            """).param("user",user).param("ticket",ticketId).query(UUID.class).optional().orElseThrow(TenantService::missing);
    }

    void condition(String user, UUID id, ConditionResponse response) {
        expectRow(db.sql("""
            update tn_condition c set response=:response from tn_lease l
            where c.id=:id and c.lease_id=l.id and l.username=:user and c.response is null
            """).param("response",response.name()).param("user",user).param("id",id).update());
    }

    void feedback(String user, FeedbackInput input) {
        db.sql("insert into tn_feedback(lease_id,rating,comment) values (:lease,:rating,:comment)")
            .param("lease",requireLease(user).id()).param("rating",input.rating()).param("comment",input.comment().trim()).update();
    }

    void reference(String user, ReferenceInput input) {
        db.sql("insert into tn_reference(username,label,latitude,longitude) values (:user,:label,:lat,:lng)")
            .param("user",user).param("label",input.label().trim()).param("lat",input.latitude()).param("lng",input.longitude()).update();
    }

    void removeReference(String user, UUID id) {
        expectRow(db.sql("delete from tn_reference where id=:id and username=:user")
            .param("user",user).param("id",id).update());
    }

    void seen(String user, UUID id) {
        expectRow(db.sql("update tn_notice set seen=true where id=:id and username=:user")
            .param("user",user).param("id",id).update());
    }

    private void notify(String user, String title, String message) {
        db.sql("insert into tn_notice(username,title,message) values (:user,:title,:message)")
            .param("user",user).param("title",title).param("message",message).update();
    }

    private static void expectRow(int count) {
        if (count == 0) throw missing();
    }

    private static ResponseStatusException missing() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND,"This record or action is unavailable.");
    }
}
