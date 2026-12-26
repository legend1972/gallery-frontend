import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import api from "../api/api";
const AuthContext = createContext(null);
import { useNavigate } from "react-router-dom";

export function AuthProvider({children}) {
    const navigate = useNavigate();
    const sessionExpiredRef = useRef(false);
    /* 사용자 조회 요청 관리 */
    const userControllerRef = useRef(null);

    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const [authRoutes, setAuthRoutes] = useState([]);

    /* 로그인 여부 */
    const authenticated = !!user?.mberNo;

    /**
     * 로그인 정보 초기화
     */
    const clearAuth = useCallback(() => {

        userControllerRef.current?.abort();
        userControllerRef.current = null;

        setUser(null);
        setAuthRoutes(prev =>
            prev.length === 0 ? prev : []
        );
        setLoading(false);

        /* 실제 저장하고 있는 경우에만 사용 */
        localStorage.removeItem("user");
        sessionStorage.removeItem("user");

    }, []);

    /**
     * 현재 로그인 사용자 조회
     */
    const fetchUser = useCallback(async () => {
        /* 기존 조회 요청 취소 */
        userControllerRef.current?.abort();
        const controller = new AbortController();

        userControllerRef.current = controller;
        setLoading(true);

        try {
            const response = await api.get("/member/me", {signal: controller.signal});

            if (controller.signal.aborted) {
                return;
            }

            const data = response.data?.data;

            if (!data?.mberNo) {
                clearAuth();
                return;
            }

            setUser(data);
            sessionExpiredRef.current = false;
        } catch (error) {
            if (
                controller.signal.aborted ||
                error.code === "ERR_CANCELED"
            ) {
                return;
            }

            if(error.response?.status === 401) {
                
                clearAuth();

                return;
            }
            console.error(
                "로그인 사용자 조회 실패",
                error.response?.data?.message ?? error.message
            );
        } finally {
            if (userControllerRef.current === controller) {

                userControllerRef.current = null;

                setLoading(false);
            }
        }
    }, [clearAuth]);

    useEffect(() => {
        const handleSessionExpired = (event) => {
            /* 중복 처리 방지 */
            if (sessionExpiredRef.current) {
                return;
            }

            /* 로그인 정보 초기화 */
            clearAuth();

            /* 이미 로그인 화면인 경우 이동 생략 */
            if (window.location.pathname === "/login") {
                return;
            }
            sessionExpiredRef.current = true;

            alert(
                event.detail?.message ||
                "로그인이 필요하거나 세션이 만료되었습니다."
            );
            navigate("/login", {
                replace: true
            });
        };

        window.addEventListener(
            "sessionExpired",
            handleSessionExpired
        );

        return () => {
            window.removeEventListener(
                "sessionExpired",
                handleSessionExpired
            );
        };

    }, [navigate, clearAuth]);

    useEffect(() => {
        fetchUser();

        return () => {
            userControllerRef.current?.abort();
            userControllerRef.current = null;
        };
    }, [fetchUser]);

    /**
     * 재로그인 성공 시 세션 만료 상태 초기화
     */
    useEffect(() => {

        if (user?.mberNo) {
            sessionExpiredRef.current = false;
        }

    }, [user?.mberNo]);

    /**
     * 로그아웃 처리
     */
    const logout = useCallback(async () => {
        try {
            const response = await api.post("/member/logout");
            console.log(response.data?.message ?? "로그아웃 성공");
        } catch (error) {
            console.error(error.response?.data?.message ?? "로그아웃 실패");
        } finally {
            clearAuth();

            sessionExpiredRef.current = false;
        }
    }, [clearAuth]);

    return (
        <AuthContext.Provider
            value={{
                user,
                setUser,
                loading,
                fetchUser,
                logout,
                authenticated,
                authRoutes,
                setAuthRoutes
            }}>
                {children}
        </AuthContext.Provider>
    );
}


export function useAuth() {
    return useContext(AuthContext);
}

