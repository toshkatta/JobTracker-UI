import { Button } from '@/shared/ui/Button.tsx';
import { EmptyState } from '@/shared/ui/EmptyState.tsx';
import { BriefcaseBusiness, Plus } from '@/shared/ui/icons.ts';

export function NoJobApplications() {
  return (
    <EmptyState
      icon={BriefcaseBusiness}
      message="You haven't added any job applications yet."
      // Opens the create modal once job-applications/05 builds it.
      action={
        <Button variant="primary" icon={Plus}>
          New job application
        </Button>
      }
    />
  );
}
