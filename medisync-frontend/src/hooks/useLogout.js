import { useNavigate } from "react-router-dom";

// Logs the user out and shows the login page, with Home behind it in the browser history.
// Without this, the Back button would open the old dashboard pages, and each one would
// redirect to login again, so Back would look like it does nothing.
function useLogout() {
    const navigate = useNavigate();

    return () => {
        localStorage.removeItem("token");

        const showLogin = () => {
            navigate("/", { replace: true });
            navigate("/login");
        };

        // React Router stores how many pages deep we are in history.state.idx
        const pagesVisited = window.history.state?.idx || 0;
        if (pagesVisited > 0) {
            // Go back to the first page; navigating from there drops the pages after it
            window.addEventListener("popstate", showLogin, { once: true });
            window.history.go(-pagesVisited);
        } else {
            showLogin();
        }
    };
}

export default useLogout;
