import { createFormHook, createFormHookContexts } from "@tanstack/react-form";
import { Button } from "@western/ui/components/button";
import { Input } from "@western/ui/components/input";
import { Label } from "@western/ui/components/label";
import type { HTMLInputTypeAttribute } from "react";

const { fieldContext, formContext, useFieldContext, useFormContext } =
  createFormHookContexts();

/** A labeled text input with its problems below it. */
const TextField = ({
  label,
  type,
}: {
  label: string;
  type?: HTMLInputTypeAttribute;
}) => {
  const field = useFieldContext<string>();
  return (
    <div className="space-y-2">
      <Label htmlFor={field.name}>{label}</Label>
      <Input
        id={field.name}
        name={field.name}
        type={type}
        value={field.state.value}
        onBlur={field.handleBlur}
        onChange={(e) => field.handleChange(e.target.value)}
      />
      {field.state.meta.errors.map((error) => (
        <p key={error?.message} className="text-red-500">
          {error?.message}
        </p>
      ))}
    </div>
  );
};

/** Sends the form; off while it can't be sent or is on its way. */
const SubmitButton = ({ label }: { label: string }) => {
  const form = useFormContext();
  return (
    <form.Subscribe
      selector={(state) => ({
        canSubmit: state.canSubmit,
        isSubmitting: state.isSubmitting,
      })}
    >
      {({ canSubmit, isSubmitting }) => (
        <Button
          type="submit"
          className="w-full"
          disabled={!canSubmit || isSubmitting}
        >
          {isSubmitting ? "Submitting..." : label}
        </Button>
      )}
    </form.Subscribe>
  );
};

/** `useForm`, with the fields and the button that this app's forms share. */
export const { useAppForm } = createFormHook({
  fieldComponents: { TextField },
  fieldContext,
  formComponents: { SubmitButton },
  formContext,
});
