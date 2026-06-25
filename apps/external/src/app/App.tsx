import { RouterProvider } from "@tanstack/react-router";
import { router } from "@/app/router";

/** App root: a non-credentialed TanStack Router shell (no auth/session/urql). */
export const App = () => <RouterProvider router={router} />;
