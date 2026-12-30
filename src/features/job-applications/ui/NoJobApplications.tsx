import { Button } from '@/shared/ui/Button.tsx';
import { EmptyState } from '@/shared/ui/EmptyState.tsx';
import { BriefcaseBusiness, Plus } from '@/shared/ui/icons.ts';

type NoJobApplicationsProps = {
  onCreate: () => void;
};

export function NoJobApplications({ onCreate }: NoJobApplicationsProps) {
  return (
    <EmptyState
      icon={BriefcaseBusiness}
      message="You haven't added any job applications yet."
      hint="Add each one you apply for to keep track of its status and notes."
      action={
        <Button variant="primary" icon={Plus} onClick={onCreate}>
          New job application
        </Button>
      }
    />
  );
}
