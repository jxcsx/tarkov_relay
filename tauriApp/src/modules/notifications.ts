import { defineStore } from "pinia";
import { toast, type ToastType } from "vue3-toastify";
import "vue3-toastify/dist/index.css";

/*
1: "info",
2: "success",
3: "warning",
4: "error"
*/

export const useNotificationStore = defineStore("notifications", () => {
    function push(msg: string, type: ToastType = "info", duration = 3500) {
        toast(msg, {
            position: "top-right",
            type,
            autoClose: duration,
            hideProgressBar: false,
            closeButton: false,
            closeOnClick: false,
            pauseOnHover: false,
            theme: "dark",
        })
    }

    const notify = {
        info: (msg: string) => push(msg, "info"),
        success: (msg: string) => push(msg, "success"),
        warning: (msg: string) => push(msg, "warning"),
        error: (msg: string) => push(msg, "error"),
    };
    return { push, notify }
})