import { redirect } from 'next/navigation';

/** Registration lives on the account page. This keeps older links working. */
export default function Page() {
  redirect('/login?mode=register');
}
