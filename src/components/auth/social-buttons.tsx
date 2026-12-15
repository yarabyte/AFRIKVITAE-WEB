"use client";

import { Apple, UserRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

type SocialButtonsProps = {
  socialLoginEnabled?: boolean;
};

export function SocialButtons({ socialLoginEnabled = false }: SocialButtonsProps) {
  if (socialLoginEnabled) {
    return (
      <div className="grid grid-cols-2 gap-3">
        <Button type="button" variant="outline" className="h-11">
          <Apple className="size-4" />
          Apple
        </Button>
        <Button type="button" variant="outline" className="h-11">
          <UserRound className="size-4" />
          Google
        </Button>
      </div>
    );
  }

  return (
    <TooltipProvider>
      <div className="grid grid-cols-2 gap-3">
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="w-full">
              <Button type="button" variant="outline" className="h-11 w-full" disabled>
                <Apple className="size-4" />
                Apple
              </Button>
            </span>
          </TooltipTrigger>
          <TooltipContent>Bientôt disponible</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="w-full">
              <Button type="button" variant="outline" className="h-11 w-full" disabled>
                <UserRound className="size-4" />
                Google
              </Button>
            </span>
          </TooltipTrigger>
          <TooltipContent>Bientôt disponible</TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  );
}
