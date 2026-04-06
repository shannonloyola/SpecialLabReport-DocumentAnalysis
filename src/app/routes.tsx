import { createBrowserRouter } from "react-router";
import { Layout } from "./components/Layout";
import { HomePage } from "./pages/HomePage";
import { UploadPage } from "./pages/UploadPage";
import { DashboardPage } from "./pages/DashboardPage";
import { QuestionDetailPage } from "./pages/QuestionDetailPage";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Layout,
    children: [
      { index: true, Component: HomePage },
      { path: "upload", Component: UploadPage },
      { path: "results", Component: DashboardPage },
      { path: "question/:id", Component: QuestionDetailPage },
    ],
  },
]);
