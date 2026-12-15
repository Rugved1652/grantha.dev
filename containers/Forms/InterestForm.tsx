'use client';
import { Choice } from '@/ui/components/Choice';

import { useId, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CircleCheck } from 'lucide-react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { productPages } from '@/grantha.config';
import { Button, Status } from '@/ui/components/Button';
import { TextField } from '@/ui/components/TextInput';
import { TextArea } from '@/ui/components/TextArea';
import { useSendInterest } from '@/api/hooks/useSendInterest';
import {
  interestSchema,
  services,
  topics,
  type FeedbackTopic,
  type Interest,
  type Plan,
  type Service,
} from '@/utils/validations/interestSchema';
import { feedbackTopics, serviceOffers } from '@/website/offers';

export type Purpose =
  | { kind: 'waitlist'; topic: Plan }
  | { kind: 'service'; topic: Service }
  | { kind: 'feedback'; topic: FeedbackTopic };

const copy = {
  waitlist: {
    submit: 'Join the waitlist',
    success: 'You’re on the waitlist.',
    detail: 'We’ll email you when early access opens.',
    notice: 'We’ll only use your email for early access. Joining is free.',
  },
  service: {
    submit: 'Request a quote',
    success: 'Request received.',
    detail: 'Emerald Tech Labs will reply by email to discuss your project and quote.',
    notice: 'We’ll use these details to discuss your project. No payment is due.',
  },
  feedback: {
    submit: 'Send feedback',
    success: 'Thanks for helping improve Grantha.',
    detail: 'Your message is in our private inbox.',
    notice:
      'Your message goes directly to the maintainers. Include your email if you’d like a reply.',
  },
};

export const InterestForm = ({ purpose }: { purpose: Purpose }) => {
  const id = useId();
  const { kind } = purpose;
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Interest>({
    resolver: zodResolver(interestSchema),
    defaultValues: { ...purpose, email: '', message: '', website: '' },
  });
  const [sent, setSent] = useState<Interest['topic']>();
  const topic = useWatch({ control, name: 'topic' });
  const privacy = topic === 'privacy';
  const { mutate, isPending, error, reset: clearMutation } = useSendInterest();
  const fields = copy[kind];
  const done = () => {
    setSent(topic);
    reset();
    clearMutation();
  };
  const subtitle = privacy
    ? 'We’ll use your address to verify the request before removing any data.'
    : fields.notice;
  const optional = kind === 'feedback' && !privacy;
  if (sent)
    return (
      <div className="interestSuccess" role="status" tabIndex={-1} ref={(el) => el?.focus()}>
        <CircleCheck aria-hidden="true" size={32} />
        <h3>{sent === 'privacy' ? 'Data request received.' : fields.success}</h3>
        <p>{sent === 'privacy' ? 'We’ll email you to verify your request.' : fields.detail}</p>
        {kind === 'feedback' && (
          <Button variant="outline" onClick={() => setSent(undefined)}>
            Send another message
          </Button>
        )}
      </div>
    );

  return (
    <form
      className="interestForm"
      noValidate
      aria-busy={isPending}
      method="post"
      onSubmit={handleSubmit((input) => {
        if (!isPending) mutate(input, { onSuccess: done });
      })}
    >
      <input
        type="text"
        autoComplete="off"
        tabIndex={-1}
        hidden
        aria-hidden="true"
        {...register('website')}
      />
      {kind !== 'waitlist' && (
        <div className="interestField">
          <label htmlFor={id + '-topic'}>{kind === 'service' ? 'Service' : 'Topic'}</label>
          <Controller
            control={control}
            name="topic"
            render={({ field }) => (
              <Choice
                label={kind === 'service' ? 'Service' : 'Topic'}
                id={id + '-topic'}
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value}
                onChange={field.onChange}
                disabled={isPending}
                aria-invalid={!!errors.topic}
                aria-describedby={errors.topic ? id + '-topicError' : undefined}
                options={
                  kind === 'service'
                    ? services.map((value) => ({
                        value,
                        label: serviceOffers[value].name + ' · ' + serviceOffers[value].price,
                      }))
                    : topics.map((value) => ({ value, label: feedbackTopics[value] }))
                }
              />
            )}
          />
          {errors.topic && (
            <p role="alert" id={id + '-topicError'}>
              {errors.topic.message}
            </p>
          )}
        </div>
      )}
      <div className="interestField">
        <label htmlFor={id + '-email'}>Email address{optional && <span> (optional)</span>}</label>
        <Controller
          control={control}
          name="email"
          render={({ field }) => (
            <TextField
              {...field}
              type="email"
              autoComplete="email"
              id={id + '-email'}
              placeholder="you@example.com"
              disabled={isPending}
              required={!optional}
              validationState={errors.email ? 'error' : 'default'}
              aria-describedby={errors.email ? id + '-emailError' : undefined}
            />
          )}
        />
        {errors.email && (
          <p role="alert" id={id + '-emailError'}>
            {errors.email.message}
          </p>
        )}
      </div>
      {kind !== 'waitlist' && (
        <div className="interestField">
          <label htmlFor={id + '-message'}>
            {kind === 'service' ? 'Tell us about your project' : 'Message'}
          </label>
          <TextArea
            disabled={isPending}
            validationState={errors.message ? 'error' : 'default'}
            errorTextId={errors.message ? id + '-messageError' : undefined}
          >
            <TextArea.Input
              {...register('message')}
              required
              id={id + '-message'}
              rows={kind === 'service' ? 4 : 6}
              aria-describedby={id + '-hint'}
              placeholder={
                kind === 'service'
                  ? 'Where are your docs today? What would you like to change?'
                  : privacy
                    ? 'Tell us what you’d like removed.'
                    : 'What worked well? What could be easier?'
              }
            />
          </TextArea>
          {errors.message && (
            <p role="alert" id={id + '-messageError'}>
              {errors.message.message}
            </p>
          )}
          <p id={id + '-hint'}>Leave out keys, tokens and private API details.</p>
        </div>
      )}
      <p className="interestNotice">
        {subtitle}{' '}
        <Link href={productPages.privacy} target="_blank" rel="noopener noreferrer">
          Privacy
        </Link>
      </p>
      {error && <p role="alert">{error.message}</p>}
      <Button
        type="submit"
        className="interestSubmit"
        loading={isPending ? Status.PENDING : Status.IDLE}
        loadingText="Sending…"
        fullWidth
      >
        {privacy ? 'Send data request' : fields.submit} <ArrowRight size={16} aria-hidden="true" />
      </Button>
    </form>
  );
};
