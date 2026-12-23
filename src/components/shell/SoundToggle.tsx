"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { isMuted, playSound, setMuted } from "@/lib/sound";

export function SoundToggle() {
  const [muted, setState] = useState(false);
  useEffect(() => setState(isMuted()), []);
  return (
    <Button
      variant="icon"
      aria-label={muted ? "Sesi aç" : "Sesi kapat"}
      title={muted ? "Sesi aç" : "Sesi kapat"}
      onClick={() => {
        setMuted(!muted);
        setState(!muted);
        if (muted) playSound("place");
      }}
    >
      <Icon name={muted ? "muted" : "sound"} size={20} />
    </Button>
  );
}
