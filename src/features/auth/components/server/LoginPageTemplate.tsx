import { LoginFormContainer } from "../client/LoginFormContainer";

type Props = {
  oauthError?: boolean | undefined;
};

export function LoginPageTemplate({ oauthError }: Props) {
  return <LoginFormContainer oauthError={oauthError} />;
}
