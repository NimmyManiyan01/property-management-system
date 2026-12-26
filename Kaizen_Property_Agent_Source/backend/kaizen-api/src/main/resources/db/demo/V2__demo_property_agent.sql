insert into pa_broker values
('shriya','kaizen-demo','Shriya N.','Kaizen Gulf Realty','Residential & Corporate Leasing','QATAR','Doha / Lusail','DEMO-QA-1042',current_date+365,current_date,true,32,4.8,4.7),
('omar','kaizen-demo','Omar Al Noor','Marina Advisory','Luxury & Commercial','DUBAI','Dubai Marina / DIFC','DEMO-AE-3302',current_date+365,current_date,true,24,4.6,4.9),
('layla','kaizen-demo','Layla Al Kuwari','Pearl Property Partners','Residential','QATAR','The Pearl / West Bay','DEMO-QA-4404',current_date+365,current_date,true,18,4.9,4.5),
('pending','kaizen-demo','Pending Agent','Kaizen Gulf Realty','Residential','QATAR','Doha','DEMO-QA-PENDING',current_date+365,null,false,0,null,null);
insert into pa_property(id,code,company_id,agent_username,owner_username,name,district,market,type,purpose,latitude,longitude,address) values
('10000000-0000-0000-0000-000000000001','QAT-PROP-001','kaizen-demo','shriya','owner','West Bay Residences','West Bay','QATAR','RESIDENTIAL','RENT',25.3278,51.5300,'West Bay, Doha'),
('10000000-0000-0000-0000-000000000002','QAT-PROP-002','kaizen-demo','shriya','owner','Lusail Marina Promenade','Marina District','QATAR','MIXED','RENT',25.3990,51.5250,'Marina District, Lusail'),
('10000000-0000-0000-0000-000000000003','QAT-PROP-003','kaizen-demo','shriya','owner','The Pearl Porto Villas','The Pearl','QATAR','RESIDENTIAL','SALE',25.3697,51.5451,'Porto Arabia, Doha'),
('10000000-0000-0000-0000-000000000004','UAE-PROP-001','kaizen-demo','shriya','owner','Marina Harbour Towers','Dubai Marina','DUBAI','RESIDENTIAL','RENT',25.0785,55.1373,'Marina Walk, Dubai'),
('10000000-0000-0000-0000-000000000005','UAE-PROP-002','kaizen-demo','shriya','owner','DIFC Gate District Offices','DIFC','DUBAI','COMMERCIAL','RENT',25.2111,55.2805,'Gate District, Dubai'),
('10000000-0000-0000-0000-000000000006','UAE-PROP-003','kaizen-demo','shriya','owner','Business Bay Crescent','Business Bay','DUBAI','MIXED','UPCOMING',25.1850,55.2713,'Business Bay, Dubai'),
('10000000-0000-0000-0000-000000000007','UAE-PRIVATE-007','kaizen-demo','omar','owner','Private Marina Collection','Dubai Marina','DUBAI','RESIDENTIAL','RENT',25.082,55.14,'Dubai Marina, Dubai');
insert into pa_unit(id,property_id,label,beds,area_sqm,monthly_rent,occupancy,vacant_since,cleaning,mep,inspection) values
('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','WB-0904',2,124,6800,'VACANT',current_date-39,true,true,true),
('20000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001','WB-1102',1,91,5500,'OCCUPIED',null,true,true,true),
('20000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000002','LM-0802',2,118,7600,'VACANT',current_date-17,true,false,false),
('20000000-0000-0000-0000-000000000004','10000000-0000-0000-0000-000000000003','Villa-04',4,390,18500,'VACANT',current_date-28,true,true,false),
('20000000-0000-0000-0000-000000000005','10000000-0000-0000-0000-000000000004','MH-1105',1,92,8800,'VACANT',current_date-46,true,true,true),
('20000000-0000-0000-0000-000000000006','10000000-0000-0000-0000-000000000004','MH-2103',2,139,12200,'OCCUPIED',null,true,true,true),
('20000000-0000-0000-0000-000000000007','10000000-0000-0000-0000-000000000005','DF-1802',0,210,24500,'VACANT',current_date-12,false,true,false),
('20000000-0000-0000-0000-000000000008','10000000-0000-0000-0000-000000000006','BB-0504',3,178,14200,'OFFLINE',null,false,false,false);
insert into pa_work(id,property_id,unit_id,kind,title,note,status,due_on,amount,source) values
('30000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001',null,'MANDATE','Find a tenant for West Bay Residences','Approved rental marketing scope for assigned units.','ACTIVE',current_date+60,null,'Owner'),
('30000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000004',null,'MANDATE','Marina Harbour leasing instruction','Review dates and agreed letting scope.','OFFERED',current_date+12,null,'Owner'),
('30000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','ENQUIRY','Corporate relocation enquiry','Looking for a furnished 2-bedroom and a weekday viewing.','QUALIFIED',current_date+2,null,'Referral'),
('30000000-0000-0000-0000-000000000004','10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000002','LEASE','West Bay tenancy renewal','Confirm owner instructions and coordinate renewal.','ACTIVE',current_date+18,null,'Leasing'),
('30000000-0000-0000-0000-000000000005','10000000-0000-0000-0000-000000000004','20000000-0000-0000-0000-000000000006','WORK_ORDER','HVAC inspection','Owner approval required before vendor assignment.','AWAITING_OWNER',current_date+3,null,'Maintenance'),
('30000000-0000-0000-0000-000000000006','10000000-0000-0000-0000-000000000001',null,'DOCUMENT','Signed owner instruction','Filed with the company document service.','REFERENCE',current_date+60,null,'DOC-QA-104'),
('30000000-0000-0000-0000-000000000007','10000000-0000-0000-0000-000000000001',null,'BUILDING_ASSET','Chiller inspection','Service date from Building Health.','SERVICE_DUE',current_date+23,null,'BLD-QA-301'),
('30000000-0000-0000-0000-000000000008','10000000-0000-0000-0000-000000000001',null,'COMPLIANCE','QA sample advertisement reference','Synthetic verification for local workflow testing.','VERIFIED',current_date+55,null,'DEMO-AD-QA-104'),
('30000000-0000-0000-0000-000000000009','10000000-0000-0000-0000-000000000001',null,'FINANCE','March letting commission estimate','Agent-visible example. Finance owns settlement.','ESTIMATE',null,3400,'Finance'),
('30000000-0000-0000-0000-000000000010','10000000-0000-0000-0000-000000000004',null,'FINANCE','Marina letting commission estimate','Agent-visible example. Finance owns settlement.','ESTIMATE',null,4400,'Finance'),
('30000000-0000-0000-0000-000000000011','10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','CONDITION','Vacant handover inspection','Keys and room checklist registered.','READY',null,null,'Inspection'),
('30000000-0000-0000-0000-000000000012','10000000-0000-0000-0000-000000000007',null,'ENQUIRY','Private portfolio enquiry','Only Omar may access this record.','NEW',current_date,null,'Direct');
insert into pa_market_licence
select username, market, licence_no, licence_expires, licence_checked, verified from pa_broker;
insert into pa_market_licence values ('shriya','DUBAI','DEMO-AE-1042',current_date+365,current_date,true);
