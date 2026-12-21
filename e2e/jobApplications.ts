import { expect, type APIRequestContext } from '@playwright/test';

// For setting up data through the API before the test drives the page.
export async function createJobApplication({
  request,
  accessToken,
  company,
  status,
  appliedOn = new Date(),
}: {
  request: APIRequestContext;
  accessToken: string;
  company: string;
  status: 'APPLIED' | 'INTERVIEW' | 'OFFER';
  appliedOn?: Date;
}) {
  const created = await request.post('/api/job-applications', {
    headers: { Authorization: `Bearer ${accessToken}` },
    data: {
      company,
      position: 'Backend Developer',
      status,
      salary: null,
      appliedOn: appliedOn.toISOString(),
    },
  });
  expect(created.status()).toBe(201);
}
