#!/usr/bin/env python3
"""Run against a fresh local demo database. Creates workflow records and withdraws the test listing."""
import datetime as dt
import http.cookiejar
import json
import os
import urllib.error
import urllib.parse
import urllib.request
import uuid

BASE = os.getenv('KAIZEN_SMOKE_ORIGIN', 'http://127.0.0.1:8081')
PASSWORD = os.environ['KAIZEN_DEMO_PASSWORD']


class Session:
    def __init__(self):
        self.http = urllib.request.build_opener(
            urllib.request.ProxyHandler({}),
            urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()),
        )

    def request(self, path, *, body=None, method='GET', expect=200, csrf=True, form=False):
        headers = {}
        if method != 'GET' and csrf:
            token = self.request('session/csrf')
            headers[token['headerName']] = token['token']
        if body is not None:
            headers['Content-Type'] = 'application/x-www-form-urlencoded' if form else 'application/json'
            body = (urllib.parse.urlencode(body) if form else json.dumps(body)).encode()
        request = urllib.request.Request(BASE + '/api/v1/' + path, body, headers, method=method)
        try:
            with self.http.open(request, timeout=45) as response:
                status, payload = response.status, response.read()
        except urllib.error.HTTPError as error:
            status, payload = error.code, error.read()
        assert status == expect, (method, path, status, expect, payload[:600])
        return json.loads(payload) if payload and status < 400 else None

    def login(self, username):
        self.request('session/login', method='POST', form=True, expect=204,
                     body={'username': username, 'password': PASSWORD})


def test():
    agent, owner, admin, pending = (Session() for _ in range(4))
    agent.request('agent/me', expect=401)
    for session, user in [(agent, 'shriya'), (owner, 'owner'), (admin, 'admin'), (pending, 'pending')]:
        session.login(user)

    properties = agent.request('agent/properties')
    property_row = next(row for row in properties if row['code'] == 'QAT-PROP-001')
    property_id = property_row['id']
    unit = next(row for row in agent.request('agent/units') if row['label'] == 'WB-0904')
    reverse_lookup = '10000000-0000-0000-0000-000000000007'
    assert reverse_lookup not in {row['id'] for row in properties}
    agent.request('agent/properties/' + reverse_lookup, expect=404)
    owner.request('agent/properties', expect=403)
    agent.request('agent/properties/' + property_id + '/saved', method='PUT', body={'saved': True}, csrf=False, expect=403)
    agent.request('agent/properties/' + property_id + '/saved', method='PUT', body={'saved': True}, expect=204)
    assert agent.request('agent/properties/' + property_id)['saved']

    draft = {'name': 'Smoke test ' + uuid.uuid4().hex[:8], 'district': 'West Bay',
             'market': 'QATAR', 'type': 'RESIDENTIAL', 'purpose': 'RENT',
             'latitude': 25.3, 'longitude': 51.5, 'address': 'West Bay, Doha'}
    pending.request('agent/properties', method='POST', body=draft, expect=403)
    created = agent.request('agent/properties', method='POST', body=draft, expect=201)
    assert created['currency'] == 'QAR'
    created_unit = agent.request('agent/properties/' + created['id'] + '/units', method='POST',
                                 body={'label': 'TEST-01', 'beds': 1, 'areaSqm': 45, 'monthlyRent': 4900}, expect=201)
    saved = agent.request('agent/properties/' + created['id'] + '/units/' + created_unit['id'] + '/readiness',
                          method='PUT', body={'version': 0, 'cleaning': True, 'mep': True, 'inspection': True})
    assert saved['version'] == 1

    def create(kind, **fields):
        return agent.request('agent/work/' + kind, method='POST', expect=201,
                             body={'propertyId': property_id, 'unitId': unit['id'], 'title': 'Smoke ' + kind, **fields})

    def stage(session, scope, record, status, expect=200):
        return session.request(scope + '/work/' + record['id'] + '/status', method='PUT', expect=expect,
                               body={'status': status, 'version': record['version']})

    listing = create('LISTING')
    stage(agent, 'agent', listing, 'PUBLISHED', 403)
    submitted = stage(agent, 'agent', listing, 'IN_REVIEW')
    stage(agent, 'agent', listing, 'WITHDRAWN', 409)
    published = stage(admin, 'agent-review', submitted, 'PUBLISHED')
    assert published['status'] == 'PUBLISHED'
    assert len(agent.request('agent/work/' + listing['id'] + '/history')) == 3
    stage(agent, 'agent', published, 'WITHDRAWN')

    enquiry = stage(agent, 'agent', create('ENQUIRY'), 'QUALIFIED')
    appointment = dt.datetime.now(dt.timezone.utc) + dt.timedelta(days=2)
    viewing = create('VIEWING', parentId=enquiry['id'], appointmentAt=appointment.isoformat())
    stage(agent, 'agent', viewing, 'COMPLETED')
    expires = (appointment + dt.timedelta(days=1)).date().isoformat()
    offer = stage(agent, 'agent', create('OFFER', parentId=enquiry['id'], dueOn=expires, amount=6500), 'SUBMITTED')
    stage(agent, 'agent', offer, 'ACCEPTED', 403)
    accepted = stage(owner, 'agent-review', offer, 'ACCEPTED')
    onboarding = create('ONBOARDING', parentId=accepted['id'])
    stage(agent, 'agent', onboarding, 'READY_FOR_LEASING')
    assert next(item for item in agent.request('agent/units') if item['id'] == unit['id'])['occupancy'] == 'VACANT'
    stage(owner, 'agent-review', accepted, 'RELEASED')

    preview = agent.request('agent/assistant/draft', method='POST',
                            body={'mode':'LISTING','propertyId':property_id,'unitId':unit['id'],'language':'ar'})
    assert unit['label'] in preview['sources']
    agent.request('agent/assistant/draft', method='POST', expect=404,
                  body={'mode':'OWNER_UPDATE','propertyId':reverse_lookup,'language':'en'})

    notice = next(row for row in agent.request('agent/notifications') if not row['read'])
    agent.request(f"agent/notifications/{notice['workId']}/{notice['version']}", method='PUT', expect=204)
    assert next(row for row in agent.request('agent/notifications') if row['workId']==notice['workId'])['read']
    agent.request('session/logout', method='POST', expect=204)
    agent.request('agent/me', expect=401)
    print('Passed: login/logout, CSRF, assignment scoping, licence gate, property/unit writes, listing review, leasing, notifications and assistant.')


if __name__ == '__main__':
    test()
