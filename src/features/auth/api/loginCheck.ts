// The latest login in another tab, until this one knows whose it is.
export type LoginCheck = {
  accessToken: string;
  completion: Promise<void>;
  end: () => void;
};

let loginCheck: LoginCheck | undefined;

// Only the latest login decides, so a new one takes the last one's place.
export function startLoginCheck({ accessToken }: { accessToken: string }) {
  let end = () => {};
  const completion = new Promise<void>((resolve) => {
    end = resolve;
  });
  const lastCheck = loginCheck;
  loginCheck = { accessToken, completion, end };
  lastCheck?.end();
}

export function endLoginCheck() {
  const lastCheck = loginCheck;
  loginCheck = undefined;
  lastCheck?.end();
}

export function getLoginBeingChecked() {
  return loginCheck;
}

export function isLoginBeingChecked({ accessToken }: { accessToken: string }) {
  return loginCheck?.accessToken === accessToken;
}

export async function waitForLoginCheck(): Promise<void> {
  if (loginCheck !== undefined) {
    await loginCheck.completion;
    // Another login may have come in meanwhile.
    await waitForLoginCheck();
  }
}
