"use client";

import { useT } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { setAuthenticated, setCurrentUser } from "@/lib/features/auth/authSlice";
import fetchData from "@/lib/fetchDataFromApi";
import { apiErrorMessage } from "@/lib/api/error-message";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Dispatch, SetStateAction, useState } from "react";
import { useForm } from "react-hook-form";
import { LuLoader } from "react-icons/lu";
import { useDispatch } from "react-redux";
import { z } from "zod";
import { useToast } from "../ui/use-toast";

const formSchema = z.object({
  name: z.string().min(2, "Name is required"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

type SignupFormProps = {
  setIsOpen?: Dispatch<SetStateAction<boolean>>;
};

const SignupForm = ({ setIsOpen }: SignupFormProps) => {
  const t = useT();
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const dispatch = useDispatch();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);

    try {

      const res = await fetchData.post("/auth/register", values);

      if (res.data.success && res.data.user) {
        // First set the cookie

        // Then update the auth state
        dispatch(setAuthenticated(true));
        dispatch(setCurrentUser(res.data.user));

        toast({
          title: t("Success"),
          description: t("You have successfully registered"),
          variant: "success",
        });

        // Small delay to ensure state is updated
        await new Promise(resolve => setTimeout(resolve, 100));
        
        setIsLoading(false);
        setIsOpen?.(false);
        router.push("/");
      }
    } catch (error: unknown) {
      const errorMessage = apiErrorMessage(error, "Registration failed. Please try again.");
      
      toast({
        title: t("Registration failed"),
        description: errorMessage,
        variant: "destructive",
      });

      if (errorMessage.includes("email")) {
        form.setError("email", { message: errorMessage });
      } else if (errorMessage.includes("password")) {
        form.setError("password", { message: errorMessage });
      }
      
      setIsLoading(false);
    }
  }
  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="flex flex-col gap-4"
        noValidate
        aria-label={t("Create account form")}
      >
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("Full name")}</FormLabel>
              <FormControl>
                <Input
                  className="h-12"
                  type="text"
                  autoComplete="name"
                  placeholder={t("Your full name")}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("Email")}</FormLabel>
              <FormControl>
                <Input
                  className="h-12"
                  type="email"
                  autoComplete="email"
                  placeholder={t("you@example.com")}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("Password")}</FormLabel>
              <FormControl>
                <Input
                  className="h-12"
                  type="password"
                  autoComplete="new-password"
                  placeholder={t("At least 8 characters")}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button
          type="submit"
          disabled={isLoading}
          className="w-full mt-2 h-12 gap-3 text-base"
        >
          {isLoading && (
            <span className="text-base animate-spin" aria-hidden="true">
              <LuLoader />
            </span>
          )}
          <span>{isLoading ? t("Creating account…") : t("Create account")}</span>
        </Button>

      </form>
    </Form>
  );
};

export default SignupForm;
