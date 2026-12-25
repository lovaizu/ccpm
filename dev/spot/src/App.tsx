import { Loading } from "solid-js";
import PaneHeader from "./elements/PaneHeader";
import SpotLayout from "./layouts/SpotLayout";
import { Router } from "./router";
import "./App.css";

export default function App() {
  return (
    <Router>
      {(props) => (
        <SpotLayout>
          <Loading fallback={<PaneHeader />}>{props.children}</Loading>
        </SpotLayout>
      )}
    </Router>
  );
}
