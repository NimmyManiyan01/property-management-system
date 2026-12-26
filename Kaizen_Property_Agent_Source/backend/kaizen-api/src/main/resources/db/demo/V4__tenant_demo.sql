insert into tn_profile values
('tariq','Tariq Al-Mansoori (Demo)','tenant.tariq@kaizen.example'),
('amina','Amina Rahman (Demo)','tenant.amina@kaizen.example');
insert into tn_lease values
('10000000-0000-0000-0001-000000000001','tariq','QAT-PROP-001','West Bay Residences','WB-1402','DEMO-QAT-LSE-2026-001','QAR',6000,date '2026-01-01',date '2026-12-31','ACTIVE');

insert into tn_posting(lease_id, posted_on, description, kind, amount)
select '10000000-0000-0000-0001-000000000001'::uuid, month::date, 'Monthly rent', 'CHARGE', 6000
from generate_series(date '2026-01-01', date '2026-12-01', interval '1 month') month
union all
select '10000000-0000-0000-0001-000000000001'::uuid, month::date+2, 'Bank transfer reconciled', 'PAYMENT', 6000
from generate_series(date '2026-01-01', date '2026-12-01', interval '1 month') month;

insert into tn_document(lease_id,title,body)
select '10000000-0000-0000-0001-000000000001'::uuid, title, body
from (values ('Property information sheet and building rules','Demonstration building information for West Bay Residences.'),
             ('Tenant onboarding checklist','Demonstration checklist for West Bay Residences.'),
             ('Tenancy agreement summary','Demonstration contract reference DEMO-QAT-LSE-2026-001.')) docs(title,body);

insert into tn_broker values
('10000000-0000-0000-0002-000000000001','Layla Al-Kuwari','Doha Portfolio Services','DEMO-QAT-421','Qatar'),
('10000000-0000-0000-0002-000000000002','Omar Al-Farsi','Marina Property Services','DEMO-DXB-233','UAE');
insert into tn_listing(code,title,area,beds,currency,rent,latitude,longitude,amenities,broker_id,published) values
('WB-0904','West Bay Residences','West Bay, Doha',2,'QAR',6800,25.3307,51.5294,'Parking, Gym, Security','10000000-0000-0000-0002-000000000001',true),
('LM-0802','Lusail Marina Promenade','Lusail Marina',3,'QAR',7600,25.4028,51.5305,'Pool, Parking, Security','10000000-0000-0000-0002-000000000001',true),
('PP-0211','Porto Arabia Residences','The Pearl, Doha',2,'QAR',8200,25.3710,51.5480,'Gym, Pool, Parking','10000000-0000-0000-0002-000000000001',true),
('MH-1105','Marina Harbour Towers','Dubai Marina',1,'AED',8800,25.0841,55.1439,'Gym, Parking, Security','10000000-0000-0000-0002-000000000002',true),
('DB-2801','Downtown Boulevard Views','Downtown Dubai',2,'AED',14200,25.1921,55.2726,'Pool, Gym, Parking','10000000-0000-0000-0002-000000000002',true),
('BB-0503','Business Bay Residences','Business Bay, Dubai',2,'AED',9600,25.1813,55.2656,'Gym, Security','10000000-0000-0000-0002-000000000002',true);

insert into tn_ticket(lease_id,title,category,description,status)
select '10000000-0000-0000-0001-000000000001'::uuid, title, category, description, status
from (values ('Air conditioning service','HVAC','The technician repaired and tested the unit.','AWAITING_TENANT'),
('Kitchen tap leak','PLUMBING','Intermittent leak around the sink fixture.','ASSIGNED'),
('Hall light replacement','ELECTRICAL','Light replaced and tested.','OWNER_CLOSED'),
('Front door adjustment','GENERAL','Door aligned and lock tested.','OWNER_CLOSED')) tickets(title,category,description,status);
insert into tn_condition(lease_id,room,observation) values
('10000000-0000-0000-0001-000000000001','Living room','Walls and flooring recorded in good condition at move-in.'),
('10000000-0000-0000-0001-000000000001','Kitchen','Cabinet fronts and appliances reviewed.'),
('10000000-0000-0000-0001-000000000001','Bedroom','Window and lock tested at move-in.');
insert into tn_notice(username,title,message) values
('tariq','Lease renewal reminder','Review your expiry date and contact the leasing team if you wish to renew.'),
('tariq','Maintenance confirmation requested','Review the completed air conditioning service.'),
('amina','Welcome to property discovery','Search and save homes before requesting a reservation.');
insert into tn_reference(username,label,latitude,longitude) values
('tariq','My Office',25.3216,51.5299),('tariq','School',25.3551,51.5145);
insert into tn_saved select 'tariq',id from tn_listing where code='PP-0211';
insert into tn_reservation(username,listing_id,expires_at,status)
select 'tariq',id,now()+interval '48 hours','HELD' from tn_listing where code in ('LM-0802','MH-1105');
