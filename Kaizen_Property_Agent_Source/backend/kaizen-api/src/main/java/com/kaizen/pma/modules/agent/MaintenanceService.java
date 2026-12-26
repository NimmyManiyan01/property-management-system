package com.kaizen.pma.modules.agent;

import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import static com.kaizen.pma.modules.agent.AgentErrors.*;
import static com.kaizen.pma.modules.agent.AgentModels.*;

@Service
@Profile("demo")
class MaintenanceService {
    private final AgentStore store;

    MaintenanceService(AgentStore store) {
        this.store=store;
    }

    MaintenanceWorkOrder detail(String actor, UUID id) {
        return view(store.maintenanceWorkOrder(actor,id));
    }

    List<MaintenanceWorkOrder> pending(String actor, boolean owner) {
        return store.pendingMaintenance(actor,owner).stream().map(this::view).toList();
    }

    @Transactional
    MaintenanceWorkOrder propose(String actor, UUID id, MaintenanceProposalInput input) {
        Work row=store.workForAgent(actor,id);
        requireWorkOrder(row);
        if (row.version()!=input.version()) throw conflict("This work order changed. Reload before submitting a new proposal.");
        MaintenanceWorkOrderRow current=store.maintenanceWorkOrder(actor,id);
        if (!java.util.Set.of("UNASSIGNED","PROPOSED").contains(current.assignmentStatus())) {
            throw conflict("This work order is already assigned or in service.");
        }
        Vendor vendor=store.vendor(input.vendorId());
        if (!vendor.verified()) throw conflict("Only an admin-verified vendor can be proposed.");
        String note=input.note()==null?"":input.note().strip();
        updateWorkVersion(row,"AWAITING_OWNER");
        store.jdbc().sql("""
            insert into pa_work_order(work_id,vendor_id,quote_amount,sla_due_on,approval_status,assignment_status,
                                      closure_status,proposal_note,owner_note,closure_note,approved_by,approved_at,assigned_at,closed_by,closed_at,updated_at)
            values(:work,:vendor,:quote,:sla,'PENDING_OWNER','PROPOSED','NOT_REQUESTED',:proposal,'','',null,null,null,null,null,now())
            on conflict(work_id) do update set vendor_id=excluded.vendor_id,quote_amount=excluded.quote_amount,
                sla_due_on=excluded.sla_due_on,approval_status='PENDING_OWNER',assignment_status='PROPOSED',
                closure_status='NOT_REQUESTED',proposal_note=excluded.proposal_note,owner_note='',closure_note='',
                approved_by=null,approved_at=null,assigned_at=null,closed_by=null,closed_at=null,updated_at=now()
            """).param("work",id).param("vendor",vendor.id()).param("quote",input.quoteAmount())
            .param("sla",input.slaDueOn()).param("proposal",note).update();
        event(row,"VENDOR_PROPOSED",vendor.company()+" · "+vendor.trade()+" · quote "+input.quoteAmount()+" · SLA "+input.slaDueOn(),actor);
        return detail(actor,id);
    }

    @Transactional
    MaintenanceWorkOrder changeStatus(String actor, UUID id, MaintenanceStatusInput input) {
        Work row=store.workForAgent(actor,id);
        requireWorkOrder(row);
        if (row.version()!=input.version()) throw conflict("This work order changed. Reload before updating it.");
        MaintenanceWorkOrderRow current=store.maintenanceWorkOrder(actor,id);
        String next=input.status();
        boolean valid=current.assignmentStatus().equals("ASSIGNED") && next.equals("IN_PROGRESS")
            || current.assignmentStatus().equals("IN_PROGRESS") && next.equals("AWAITING_CLOSURE");
        if (!valid) throw conflict("Move the work order through its current stage before taking this action.");
        updateWorkVersion(row,next);
        store.jdbc().sql("update pa_work_order set assignment_status=:status,closure_status=case when :status='AWAITING_CLOSURE' then 'PENDING_OWNER' else closure_status end,updated_at=now() where work_id=:work")
            .param("status",next).param("work",id).update();
        event(row,"WORK_ORDER_"+next,"Work order moved to "+next.toLowerCase(Locale.ROOT).replace('_',' ')+".",actor);
        return detail(actor,id);
    }

    @Transactional
    MaintenanceWorkOrder approve(String actor, boolean owner, UUID id, MaintenanceApprovalInput input) {
        Work row=store.workForReviewer(actor,owner,id);
        requireWorkOrder(row);
        if (row.version()!=input.version()) throw conflict("This work order changed. Reload before reviewing it.");
        MaintenanceWorkOrderRow current=store.maintenanceWorkOrderForReviewer(actor,owner,id);
        String note=input.note()==null?"":input.note().strip();
        boolean approved=input.decision().equals("APPROVED");
        if (current.closureStatus().equals("PENDING_OWNER")) {
            String status=approved?"CLOSED":"IN_PROGRESS";
            int changed=store.jdbc().sql("""
                update pa_work_order set closure_status=:closure,assignment_status=:assignment,closure_note=:note,
                    closed_by=case when :approved then :actor else null end,
                    closed_at=case when :approved then now() else null end,updated_at=now()
                where work_id=:work and closure_status='PENDING_OWNER'
                """).param("closure",approved?"APPROVED":"REJECTED").param("assignment",approved?"CLOSED":"IN_PROGRESS")
                .param("note",note).param("actor",actor).param("approved",approved).param("work",id).update();
            if (changed==0) throw conflict("The closure request was already reviewed. Reload and try again.");
            updateWorkVersion(row,status);
            event(row,approved?"OWNER_CLOSED_WORK_ORDER":"OWNER_REQUESTED_MORE_WORK",
                note.isBlank()?(approved?"Owner approved final closure.":"Owner requested more service work."):note,actor);
            return view(store.maintenanceWorkOrderForReviewer(actor,owner,id));
        }
        if (!current.approvalStatus().equals("PENDING_OWNER") || current.vendorId()==null) {
            throw conflict("This work order does not have a pending vendor proposal.");
        }
        String status=approved?"ASSIGNED":"AWAITING_OWNER";
        String assignment=approved?"ASSIGNED":"UNASSIGNED";
        int changed=store.jdbc().sql("""
            update pa_work_order set approval_status=:approval,assignment_status=:assignment,owner_note=:note,
                approved_by=:actor,approved_at=case when :approved then now() else null end,
                assigned_at=case when :approved then now() else null end,updated_at=now()
            where work_id=:work and approval_status='PENDING_OWNER'
            """).param("approval",approved?"APPROVED":"REJECTED").param("assignment",assignment)
            .param("note",note).param("actor",actor).param("approved",approved).param("work",id).update();
        if (changed==0) throw conflict("The vendor proposal was already reviewed. Reload and try again.");
        updateWorkVersion(row,status);
        event(row,approved?"OWNER_APPROVED_VENDOR":"OWNER_REJECTED_VENDOR",
            note.isBlank()?(approved?"Vendor proposal approved.":"Vendor proposal rejected."):note,actor);
        return view(store.maintenanceWorkOrderForReviewer(actor,owner,id));
    }

    private MaintenanceWorkOrder view(MaintenanceWorkOrderRow row) {
        return new MaintenanceWorkOrder(row.workId(),row.title(),row.propertyName(),row.currency(),row.workStatus(),row.version(),
            row.vendorId(),row.vendorName(),row.vendorCompany(),row.vendorTrade(),row.vendorPhone(),row.vendorEmail(),
            row.vendorRating(),row.vendorVerified(),row.quoteAmount(),row.slaDueOn(),row.approvalStatus(),
            row.assignmentStatus(),row.closureStatus(),row.proposalNote(),row.ownerNote(),row.closureNote(),
            row.approvedBy(),row.approvedAt(),row.assignedAt(),row.closedBy(),row.closedAt(),
            store.maintenanceEvents(row.workId()));
    }

    private void updateWorkVersion(Work row, String status) {
        int changed=store.jdbc().sql("""
            update pa_work set status=:status,version=version+1,updated_at=now()
            where id=:id and version=:version
            """).param("status",status).param("id",row.id()).param("version",row.version()).update();
        if (changed==0) throw conflict("Record changed. Reload before retrying.");
    }

    private void event(Work row, String type, String note, String actor) {
        store.jdbc().sql("insert into pa_work_order_event(work_id,actor,event_type,note) values(:work,:actor,:type,:note)")
            .param("work",row.id()).param("actor",actor).param("type",type).param("note",note).update();
        store.audit(row.propertyId(),row.id(),actor,type);
    }

    private static void requireWorkOrder(Work row) {
        if (row.kind()!=Kind.WORK_ORDER) throw forbidden("Maintenance coordination is available only for work orders.");
    }

}
