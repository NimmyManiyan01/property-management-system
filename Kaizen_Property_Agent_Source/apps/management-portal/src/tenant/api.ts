import { get, upload, write } from '../shared/session-api';

export type Lease = {
  id: string; propertyCode: string; residence: string; unit: string; contract: string;
  currency: 'QAR' | 'AED'; monthlyRent: number; startOn: string; endOn: string; status: string;
};

export type Document = { id: string; title: string };
export type Ticket = { id: string; title: string; category: string; description: string; status: string; createdAt: string; vendorId?: string; vendorName?: string; vendorCompany?: string; vendorTrade?: string; vendorPhone?: string; vendorEmail?: string; vendorRating?: number; vendorVerified?: boolean; scheduledFor?: string; resolvedAt?: string; attachmentCount?: number };
export type MaintenanceAssignment = { workId: string; title: string; propertyName: string; unit: string; status: string; vendorName: string; vendorCompany: string; vendorTrade: string; vendorPhone?: string; vendorEmail?: string; vendorRating?: number; vendorVerified?: boolean; slaDueOn?: string; assignedAt?: string };
export type TicketAttachment = { id: string; fileName: string; contentType: string; sizeBytes: number; uploadedAt: string };
export type Condition = { id: string; room: string; observation: string; response: 'ACKNOWLEDGED' | 'FOLLOW_UP' | null };
export type LifecycleEvent = { id: string; eventType: string; eventAt: string; status: 'COMPLETED'|'CURRENT'|'PLANNED'; note: string };
export type ContactRequest = { id: string; recipientType: 'PROPERTY_AGENT'|'PROPERTY_OWNER'; recipientName: string; category: string; subject: string; message: string; urgency: 'NORMAL'|'URGENT'; status: string; ticketId?: string; createdAt: string };
export type Notice = { id: string; title: string; message: string; seen: boolean };
export type Listing = {
  id: string; code: string; title: string; area: string; beds: number; currency: 'QAR' | 'AED';
  rent: number; latitude: number; longitude: number; amenities: string; brokerName: string; saved: boolean; held: boolean;
};
export type Broker = { id: string; name: string; agency: string; license: string; market: string };
export type Reservation = { id: string; listingId: string; title: string; code: string; status: string; expiresAt: string; applicationSubmitted: boolean };
export type Reference = { id: string; label: string; latitude: number; longitude: number };
export type Feedback = { id: string; rating: number; comment: string; createdAt: string };
export type Overview = {
  profile: { displayName: string; email: string }; lease: Lease | null; documents: Document[]; tickets: Ticket[]; maintenanceAssignments?: MaintenanceAssignment[];
  conditions: Condition[]; notices: Notice[]; reservations: Reservation[]; references: Reference[]; feedback: Feedback[]; lifecycle?: LifecycleEvent[]; contactRequests?: ContactRequest[];
  viewings: ViewingRequest[];
};
export type ViewingRequest = { id: string; listingId: string; listingTitle: string; listingCode: string; brokerName: string; preferredDate: string; preferredWindow: 'MORNING'|'AFTERNOON'|'EVENING'; note: string; status: string; createdAt: string };
export type Statement = {
  currency: Lease['currency']; openingBalance: number; charged: number; paid: number; closingBalance: number;
  entries: { postedOn: string; description: string; kind: 'CHARGE' | 'PAYMENT'; amount: number }[];
};

const tenant = 'tenant/';
export const tenantApi = {
  overview: () => get<Overview>(tenant+'overview'),
  updateProfile: (input: {displayName:string;email:string}) => write<void>(tenant+'profile','PUT',input),
  listings: () => get<Listing[]>(tenant+'listings'),
  brokers: () => get<Broker[]>(tenant+'brokers'),
  statement: (year: number, month: string) => get<Statement>(tenant+'statement?'+new URLSearchParams({ year:String(year), ...(month ? {month} : {}) })),
  document: (id: string) => get<{ title: string; body: string }>(tenant+'documents/'+id),
  save: (id: string, saved: boolean) => write<void>(tenant+'saved/'+id,'PUT',{saved}),
  reserve: (id: string) => write<void>(tenant+'reservations/'+id,'POST'),
  apply: (id: string) => write<void>(tenant+'reservations/'+id+'/application','POST'),
  cancel: (id: string) => write<void>(tenant+'reservations/'+id,'DELETE'),
  requestViewing: (input: {listingId:string;preferredDate:string;preferredWindow:'MORNING'|'AFTERNOON'|'EVENING';note:string}) => write<void>(tenant+'viewings','POST',input),
  cancelViewing: (id: string) => write<void>(tenant+'viewings/'+id,'DELETE'),
  ticket: (input: {title:string; category:string; description:string}) => write<void>(tenant+'tickets','POST',input),
  confirm: (id: string) => write<void>(tenant+'tickets/'+id+'/confirmation','PUT'),
  attachments: (id: string) => get<TicketAttachment[]>(tenant+'tickets/'+id+'/attachments'),
  uploadAttachment: (id: string, file: File) => upload<void>(tenant+'tickets/'+id+'/attachments',file),
  attachmentUrl: (ticketId: string, attachmentId: string) => '/api/v1/'+tenant+'tickets/'+ticketId+'/attachments/'+attachmentId,
  condition: (id: string, response: string) => write<void>(tenant+'condition/'+id,'PUT',{response}),
  feedback: (rating: number, comment: string) => write<void>(tenant+'feedback','POST',{rating,comment}),
  contact: (input: {recipientType:string;category:string;urgency:string;ticketId?:string|null;subject:string;message:string}) => write<void>(tenant+'contact-requests','POST',input),
  reference: (input: Omit<Reference,'id'>) => write<void>(tenant+'references','POST',input),
  removeReference: (id: string) => write<void>(tenant+'references/'+id,'DELETE'),
  seen: (id: string) => write<void>(tenant+'notifications/'+id+'/read','PUT'),
};
export type Run = (action:()=>Promise<void>, message:string)=>Promise<boolean>;

export const money = (cur: string, n: number, digits=2) =>
  cur+' '+new Intl.NumberFormat('en',{minimumFractionDigits:digits,maximumFractionDigits:digits}).format(n);
export const statusLabel = (s: string) => s.toLowerCase().split('_').map(x=>x[0].toUpperCase()+x.slice(1)).join(' ');
