import { Navigate, useLocation } from "react-router-dom";
import { type JSX } from "react";
import Cookies from "js-cookie";
import { HOME_PATH } from "../utils/routes";

interface PrivateRouteProps {
  children: JSX.Element;
  /** Hides the page from regular users. The API enforces the same rule itself. */
  adminOnly?: boolean;
}

const PrivateRoute = ({ children, adminOnly = false }: PrivateRouteProps) => {
  const token = Cookies.get("access_token");
  const location = useLocation();

  if (token === undefined) {
    // Redirect unauthenticated users to the login page
    return <Navigate to="/" state={{ from: location }} replace />;
  } else if (
    token !== undefined &&
    (location.pathname === "/" || location.pathname === "/sign-up")
  ) {
    return <Navigate to={HOME_PATH} state={{ from: location }} replace />;
  } else if (adminOnly && localStorage.getItem("role") !== "admin") {
    return <Navigate to={HOME_PATH} replace />;
  } else {
    return children;
  }
};

export default PrivateRoute;
