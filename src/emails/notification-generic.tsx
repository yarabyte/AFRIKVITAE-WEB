import { Section, Text } from "react-email";

import { EmailLayout } from "./components/email-layout";

type NotificationGenericEmailProps = {
  title: string;
  body: string;
};

export default function NotificationGenericEmail({
  title = "Notification AFRIKVITAE",
  body = "Vous avez une nouvelle notification.",
}: NotificationGenericEmailProps) {
  return (
    <EmailLayout preview={title} title={title}>
      <Section>
        <Text className="text-muted mt-0 text-base">{body}</Text>
      </Section>
    </EmailLayout>
  );
}
