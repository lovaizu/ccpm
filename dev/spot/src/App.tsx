// The page as a whole: spot's layout around the page the address names.
import { Loading } from "solid-js";
import SpotLayout from "./layouts/SpotLayout";
import { Router } from "./router";
import "./App.css";

export default function App() {
  return (
    <Router>
      {(props) => (
        <SpotLayout>
          <Loading>{props.children}</Loading>
        </SpotLayout>
      )}
    </Router>
  );
}
