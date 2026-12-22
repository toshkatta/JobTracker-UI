import { useState } from 'react';

import { Button } from '@/shared/ui/Button.tsx';
import { Pencil } from '@/shared/ui/icons.ts';

import type { JobApplication } from '../domain/jobApplication.ts';
import { EditJobApplicationModal } from './EditJobApplicationModal.tsx';

type EditJobApplicationActionProps = {
  jobApplication: JobApplication;
};

export function EditJobApplicationAction({
  jobApplication,
}: EditJobApplicationActionProps) {
  const [isEditing, setIsEditing] = useState(false);
  // As the form opened with it, though a refetch may change it meanwhile.
  const [editedJobApplication, setEditedJobApplication] =
    useState(jobApplication);

  function openEditModal() {
    setEditedJobApplication(jobApplication);
    setIsEditing(true);
  }

  return (
    <>
      <Button icon={Pencil} iconTone="blue" onClick={openEditModal}>
        Edit
      </Button>
      <EditJobApplicationModal
        isOpen={isEditing}
        jobApplication={editedJobApplication}
        onClose={() => setIsEditing(false)}
      />
    </>
  );
}
