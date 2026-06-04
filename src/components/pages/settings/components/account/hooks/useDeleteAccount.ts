import { useMutation } from "@tanstack/react-query";

import { deleteAccount } from "../api/settings";

export const useDeleteAccount = () => useMutation({ mutationFn: deleteAccount });
