update tn_ticket t set vendor_id=v.id
from tn_vendor v
where t.vendor_id is null
  and ((t.category='HVAC' and v.trade like 'HVAC%')
    or (t.category='PLUMBING' and v.trade like 'Plumbing%')
    or (t.category='ELECTRICAL' and v.trade like 'Electrical%'));
