"use client";

import { useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";
import type { Control, FieldPath, FieldValues } from "react-hook-form";

import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { PASSWORD_POLICY_HINT } from "@/lib/password";
import { cn } from "@/lib/utils";

type PasswordFieldProps<T extends FieldValues> = {
  control: Control<T>;
  name: FieldPath<T>;
  label?: string;
  hideLabel?: boolean;
  showHint?: boolean;
  autoComplete?: string;
};

export function PasswordField<T extends FieldValues>({
  control,
  name,
  label = "Mot de passe",
  hideLabel = false,
  showHint = false,
  autoComplete = "current-password",
}: PasswordFieldProps<T>) {
  const [visible, setVisible] = useState(false);

  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          {hideLabel ? null : <FormLabel>{label}</FormLabel>}
          <div className="relative flex items-center">
            <Lock
              className="text-outline pointer-events-none absolute left-3 z-10 size-5"
              aria-hidden
            />
            <FormControl>
              <Input
                {...field}
                type={visible ? "text" : "password"}
                autoComplete={autoComplete}
                className={cn("bg-surface-container-lowest h-11 pr-10 pl-10")}
              />
            </FormControl>
            <button
              type="button"
              className="text-outline hover:text-on-surface absolute right-3 z-10"
              aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
              onClick={() => setVisible((value) => !value)}
            >
              {visible ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
            </button>
          </div>
          {showHint ? <FormDescription>{PASSWORD_POLICY_HINT}</FormDescription> : null}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
