import {
  AuthenticationDetails,
  CognitoUser,
  CognitoUserAttribute,
  CognitoUserPool,
  CognitoUserSession,
} from "amazon-cognito-identity-js";

export interface AuthSession {
  email: string;
  idToken: string;
  isDemo: boolean;
}

const USER_POOL_ID = process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID || "";
const CLIENT_ID = process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID || "";
const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

function getUserPool(): CognitoUserPool {
  if (!USER_POOL_ID || !CLIENT_ID) {
    throw new Error(
      "Cognito environment variables (NEXT_PUBLIC_COGNITO_USER_POOL_ID, NEXT_PUBLIC_COGNITO_CLIENT_ID) are not configured."
    );
  }
  return new CognitoUserPool({
    UserPoolId: USER_POOL_ID,
    ClientId: CLIENT_ID,
  });
}

export function isCognitoConfigured(): boolean {
  return Boolean(USER_POOL_ID && CLIENT_ID);
}

export function isDemoModeEnabled(): boolean {
  return DEMO_MODE;
}

export function signUpUser(email: string, password: string, name?: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const pool = getUserPool();
    const attributes = [new CognitoUserAttribute({ Name: "email", Value: email })];
    if (name?.trim()) {
      attributes.push(new CognitoUserAttribute({ Name: "name", Value: name.trim() }));
    }

    pool.signUp(email, password, attributes, [], (err) => {
      if (err) {
        reject(err);
        return;
      }
      resolve();
    });
  });
}

export function confirmSignUpUser(email: string, code: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const user = new CognitoUser({ Username: email, Pool: getUserPool() });
    user.confirmRegistration(code.trim(), true, (err) => {
      if (err) {
        reject(err);
        return;
      }
      resolve();
    });
  });
}

export function signInUser(email: string, password: string): Promise<AuthSession> {
  return new Promise((resolve, reject) => {
    const user = new CognitoUser({ Username: email, Pool: getUserPool() });
    const authDetails = new AuthenticationDetails({ Username: email, Password: password });

    user.authenticateUser(authDetails, {
      onSuccess: (session: CognitoUserSession) => {
        resolve({
          email,
          idToken: session.getIdToken().getJwtToken(),
          isDemo: false,
        });
      },
      onFailure: (err) => reject(err),
    });
  });
}

export function restoreSession(): Promise<AuthSession | null> {
  return new Promise((resolve) => {
    if (!isCognitoConfigured()) {
      resolve(null);
      return;
    }
    const pool = getUserPool();
    const current = pool.getCurrentUser();
    if (!current) {
      resolve(null);
      return;
    }
    current.getSession((err: Error | null, session: CognitoUserSession | null) => {
      if (err || !session || !session.isValid()) {
        resolve(null);
        return;
      }
      const payload = session.getIdToken().decodePayload();
      resolve({
        email: String(payload.email || current.getUsername()),
        idToken: session.getIdToken().getJwtToken(),
        isDemo: false,
      });
    });
  });
}

export function signOutUser(): void {
  if (!isCognitoConfigured()) return;
  const current = getUserPool().getCurrentUser();
  current?.signOut();
}
