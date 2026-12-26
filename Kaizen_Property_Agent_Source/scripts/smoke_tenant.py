"""Exercise demo Tenant REST flows and role isolation on a development database."""
from smoke import Session


def test():
    anonymous = Session()
    anonymous.request('tenant/overview', expect=401)
    tenant, prospect, agent = (Session() for _ in range(3))
    tenant.login('tariq')
    prospect.login('amina')
    agent.login('shriya')

    agent.request('tenant/overview', expect=403)
    tenant.request('agent/me', expect=403)
    overview = tenant.request('tenant/overview')
    assert overview['lease']['currency'] == 'QAR'
    assert prospect.request('tenant/overview')['lease'] is None
    assert prospect.request('tenant/overview')['references'] == []
    document = overview['documents'][0]['id']
    assert tenant.request('tenant/documents/' + document)['body']
    prospect.request('tenant/documents/' + document, expect=404)
    prospect.request('tenant/statement?year=2026', expect=409)

    yearly = tenant.request('tenant/statement?year=2026')
    monthly = tenant.request('tenant/statement?year=2026&month=12')
    assert (yearly['charged'], yearly['paid'], yearly['closingBalance']) == (72000, 72000, 0)
    assert (monthly['charged'], monthly['paid'], monthly['closingBalance']) == (6000, 6000, 0)
    tenant.request('tenant/statement?year=2026&month=13', expect=400)

    listing = next(x for x in tenant.request('tenant/listings') if not x['held'])
    identifier = listing['id']
    tenant.request('tenant/saved/'+identifier, body={'saved': True}, method='PUT', expect=403, csrf=False)
    tenant.request('tenant/saved/'+identifier, body={'saved': True}, method='PUT', expect=204)
    saved = next(x for x in tenant.request('tenant/listings') if x['id']==identifier)
    assert saved['saved']
    tenant.request('tenant/reservations/'+identifier, method='POST', expect=204)
    tenant.request('tenant/reservations/'+identifier, method='POST', expect=204)
    prospect.request('tenant/reservations/'+identifier, method='POST', expect=409)
    matching = [row for row in tenant.request('tenant/overview')['reservations'] if row['listingId']==identifier and row['status']=='HELD']
    assert len(matching)==1
    prospect.request('tenant/reservations/'+matching[0]['id']+'/application', method='POST', expect=404)
    tenant.request('tenant/reservations/'+matching[0]['id']+'/application', method='POST', expect=204)
    assert any(row['id']==matching[0]['id'] and row['applicationSubmitted'] for row in tenant.request('tenant/overview')['reservations'])
    prospect.request('tenant/reservations/'+matching[0]['id'], method='DELETE', expect=404)
    tenant.request('tenant/reservations/'+matching[0]['id'], method='DELETE', expect=204)
    prospect.request('tenant/reservations/'+identifier, method='POST', expect=204)
    prospect_view = prospect.request('tenant/overview')
    assert prospect_view['lease'] is None
    prospect.request('tenant/reservations/'+prospect_view['reservations'][0]['id'], method='DELETE', expect=204)

    ticket_input={'title':'Smoke test leak','category':'PLUMBING','description':'Water around the kitchen fixture.'}
    prospect.request('tenant/tickets', method='POST', body=ticket_input, expect=409)
    tenant.request('tenant/tickets', method='POST', body=ticket_input, expect=204)
    assert any(row['title']==ticket_input['title'] for row in tenant.request('tenant/overview')['tickets'])
    awaiting = next((row for row in overview['tickets'] if row['status']=='AWAITING_TENANT'),None)
    if awaiting:
        prospect.request('tenant/tickets/'+awaiting['id']+'/confirmation', method='PUT', expect=404)
        tenant.request('tenant/tickets/'+awaiting['id']+'/confirmation', method='PUT', expect=204)
        assert any(row['id']==awaiting['id'] and row['status']=='TENANT_CONFIRMED' for row in tenant.request('tenant/overview')['tickets'])

    condition = next((row for row in overview['conditions'] if row['response'] is None),None)
    if condition:
        tenant.request('tenant/condition/'+condition['id'], method='PUT', body={'response':'ACKNOWLEDGED'}, expect=204)
    tenant.request('tenant/feedback', method='POST', body={'rating':5,'comment':'Demo feedback'}, expect=204)
    tenant.request('tenant/references', method='POST', body={'label':'Test office','latitude':25.322,'longitude':51.529}, expect=204)
    reference = next(row for row in tenant.request('tenant/overview')['references'] if row['label']=='Test office')
    prospect.request('tenant/references/'+reference['id'], method='DELETE', expect=404)
    tenant.request('tenant/references/'+reference['id'], method='DELETE', expect=204)
    tenant.request('tenant/notifications/'+overview['notices'][0]['id']+'/read', method='PUT', expect=204)
    tenant.request('session/logout', method='POST', expect=204)
    tenant.request('tenant/overview', expect=401)
    print('Tenant: ledger, reservation locking, maintenance, passport, privacy and role isolation passed.')


if __name__=='__main__':
    test()
