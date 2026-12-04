import { CheckItem } from "../components/check-item";
import { FeaturePhone } from "../components/feature-phone";
import { MessageTabs } from "../components/message-tabs";
import { SectionHeading } from "../components/section-heading";
import { parentMessageFacts, parentMessages, SMS_SENDER } from "../content/parent-messages";

/** "What parents receive": the SMS a parent gets on a basic phone, by type. */
export function ParentMessages() {
  return (
    <section
      id="parents"
      data-surface="dark"
      aria-labelledby="parents-title"
      className="overflow-hidden bg-brand py-section text-white"
    >
      <div className="container-page">
        <MessageTabs
          label="Choose a message"
          dayLabel="One parent’s Monday"
          intro={
            <SectionHeading
              id="parents-title"
              eyebrow="What parents receive"
              title="Every parent kept informed — on any phone."
              lead="Attendance, fees and results reach parents by SMS the moment they happen. Choose a message to see it."
            />
          }
          footer={
            <ul className="flex flex-col gap-2.5 text-body-sm text-on-dark">
              {parentMessageFacts.map((fact) => (
                <CheckItem key={fact} iconClassName="text-accent">
                  {fact}
                </CheckItem>
              ))}
            </ul>
          }
          items={parentMessages.map((message) => {
            const Icon = message.icon;
            return {
              id: message.id,
              label: message.label,
              when: message.when,
              time: message.time,
              icon: <Icon aria-hidden="true" />,
              panel: <FeaturePhone sender={SMS_SENDER} time={message.time} text={message.text} />,
            };
          })}
        />
      </div>
    </section>
  );
}
