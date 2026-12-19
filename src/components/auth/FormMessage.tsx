type FormMessageProps = {
  error?: string;
  success?: string;
};

export function FormMessage({ error, success }: FormMessageProps) {
  if (error) {
    return (
      <p className="form-message form-error" role="alert">
        {error}
      </p>
    );
  }
  if (success) {
    return (
      <p className="form-message form-success" role="status">
        {success}
      </p>
    );
  }
  return null;
}
