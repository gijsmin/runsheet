export const AttendeeCreateSection = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <section className="space-y-3">
    <h3 className="font-medium text-foreground text-sm">{title}</h3>
    {children}
  </section>
);
