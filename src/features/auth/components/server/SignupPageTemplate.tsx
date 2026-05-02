import { SignupFormContainer } from "../client/SignupFormContainer";

type Props = {
  oauthError?: boolean | undefined;
};

export function SignupPageTemplate({ oauthError }: Props) {
  return <SignupFormContainer oauthError={oauthError} />;
}
