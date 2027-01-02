import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';

import { useCreateCpqQuote } from '../../lib/server-state';
import { ErrorAlert } from '../../ui/Alert';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import { TextInput } from '../../ui/TextInput';
import { useToast } from '../../ui/Toast';

const NAME_ID = 'quote-company-name';

export function NewQuoteDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [companyName, setCompanyName] = useState('');
  const [showError, setShowError] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();
  const create = useCreateCpqQuote();

  function close() {
    setCompanyName('');
    setShowError(false);
    create.reset();
    onClose();
  }

  const nameError = companyName.trim() ? null : 'Enter the company name.';

  function submit(event: FormEvent) {
    event.preventDefault();
    setShowError(true);
    if (nameError) {
      document.getElementById(NAME_ID)?.focus();
      return;
    }
    create.mutate(
      { companyName: companyName.trim() },
      {
        onSuccess: ({ id }) => {
          toast('Quote created');
          close();
          navigate(`/cpq/quotes/${id}`);
        },
      },
    );
  }

  return (
    <Dialog open={open} title="New quote" onClose={close}>
      <form onSubmit={submit} noValidate className="mt-4 space-y-4">
        <TextInput
          id={NAME_ID}
          label="Company name"
          name="organization"
          autoComplete="organization"
          autoFocus
          maxLength={200}
          value={companyName}
          error={showError ? nameError : null}
          onChange={(event) => {
            setCompanyName(event.target.value);
            create.reset();
          }}
          // The error shows once the field was filled then left, never for a field just skipped.
          onBlur={() => companyName && setShowError(true)}
        />
        <ErrorAlert error={create.error} />
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="default" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" loading={create.isPending}>
            Create quote
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
