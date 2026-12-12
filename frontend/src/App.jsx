import {
    BrowserRouter,
    Routes,
    Route,
    Navigate,
} from "react-router-dom";

import Register from "./pages/Register";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import PlaceholderPage from "./pages/PlaceholderPage";
import Profile from "./pages/Profile";
import MySkills from "./pages/MySkills";
import FindSkills from "./pages/FindSkills";
import ExchangeRequests from "./pages/ExchangeRequests";
import Sessions from "./pages/Sessions";
import Messages from "./pages/Messages";
import Reviews from "./pages/Reviews";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";

import ProtectedRoute from "./components/ProtectedRoute";
import StudentLayout from "./components/StudentLayout";

import { AuthProvider } from "./context/AuthContext";

function App() {
    return (
        <BrowserRouter>
            <AuthProvider>

                <Routes>

                    <Route
                        path="/"
                        element={<Navigate to="/dashboard" replace />}
                    />

                    <Route
                        path="/register"
                        element={<Register />}
                    />

                     <Route
                        path="/login"
                        element={<Login />}
                    />

                    <Route
                        path="/forgot-password"
                        element={<ForgotPassword />}
                    />

                    <Route
                         path="/reset-password/:uid/:token"
                        element={<ResetPassword />}
                    />

                    <Route element={<ProtectedRoute />}>

                        <Route element={<StudentLayout />}>

                            <Route
                                path="/dashboard"
                                element={<Dashboard />}
                            />

                            <Route path="/profile" element={<Profile />} />

                            <Route path="/my-skills" element={<MySkills />} />

                            <Route path="/find-skills" element={<FindSkills />} />
                            <Route
                                path="exchange-requests"
                                element={<ExchangeRequests />}
                            />

                            <Route path="sessions" element={<Sessions />} />

                            <Route path="messages" element={<Messages />} />

                            <Route path="reviews" element={<Reviews />} />

                            {/* <Route path="/settings" element={<PlaceholderPage />} /> */}

                        </Route>

                    </Route>

                </Routes>

            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;