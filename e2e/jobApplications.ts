import { expect, type APIRequestContext } from '@playwright/test';

// For setting up data through the API before the test drives the page.
export async function createJobApplication({
  request,
  accessToken,
  company,
  status,
}: {
  request: APIRequestContext;
  accessToken: string;
  company: string;
  status: 'APPLIED' | 'INTERVIEW' | 'OFFER';
}) {
  const created = await request.post('/api/job-applications', {
    headers: { Authorization: `Bearer ${accessToken}` },
    data: {
      company,
      position: 'Backend Developer',
      status,
      salary: null,
      appliedOn: new Date().toISOString(),
    },
  });
  expect(created.status()).toBe(201);
}
