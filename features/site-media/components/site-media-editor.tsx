"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import {
  HERO_SPEC,
  isUploadedSiteImage,
  LOGO_SPEC,
  MAX_HERO_IMAGES,
  MAX_HIDDEN_HERO_IMAGES,
} from "@/lib/site-image-url";

import {
  resetSiteMediaAction,
  saveSiteMediaAction,
  type SiteMediaActionResult,
} from "../api/save-site-media";
import type { SiteMedia } from "../schema/site-media.schema";

type Kind = "HERO" | "LOGO";
/**
 * What the file picker is choosing for: a new hero image, a replacement for a
 * shown or hidden one, or the logo.
 */
type Target = { kind: "HERO"; list: "shown" | "hidden"; index: number | null } | { kind: "LOGO" };
/** Which two-click confirm is armed. `hero-2` is shown image 3, `hidden-0` hidden image 1. */
type Confirming = "logo" | "reset" | `hero-${number}` | `hidden-${number}` | null;

const ACCEPT = "image/jpeg,image/png,image/webp";

async function upload(kind: Kind, file: File): Promise<{ url: string } | { error: string }> {
  const body = new FormData();
  body.append("kind", kind);
  body.append("file", file);
  try {
    const response = await fetch("/api/admin/site-image", { method: "POST", body });
    const json = (await response.json().catch(() => null)) as {
      url?: string;
      error?: string;
    } | null;
    if (response.ok && json?.url) return { url: json.url };
    return { error: json?.error ?? "The upload didn't work. Try again." };
  } catch {
    return { error: "The upload didn't reach the server. Check your connection and try again." };
  }
}

function Spec({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div className="bg-muted/50 border-border rounded-md border p-4 text-sm">
      <p className="text-foreground font-medium">{title}</p>
      <ul className="text-muted-foreground mt-2 list-disc space-y-1 pl-5">
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Hero images and logo, editable by the business.
 *
 * Uploading and going live are separate steps, like the team editor: a file is
 * uploaded (and checked) as soon as it is picked, but the site only changes on
 * Save. That lets the admin swap three photos and reorder them without the
 * homepage passing through every intermediate state.
 */
export function SiteMediaEditor({ media, customised }: { media: SiteMedia; customised: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<SiteMediaActionResult | null>(null);

  const [heroImages, setHeroImages] = useState<string[]>(media.heroImages);
  const [hidden, setHidden] = useState<string[]>(media.hiddenHeroImages);
  const [logo, setLogo] = useState<string | null>(media.logo);
  // Rebuild the draft when a save or restore brings back different media, so
  // after "Restore" the form shows the originals rather than the discarded draft.
  const [source, setSource] = useState(media);
  if (source !== media) {
    setSource(media);
    setHeroImages(media.heroImages);
    setHidden(media.hiddenHeroImages);
    setLogo(media.logo);
  }

  const [uploading, setUploading] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<{ kind: Kind; message: string } | null>(null);
  const [confirming, setConfirming] = useState<Confirming>(null);

  const fileInput = useRef<HTMLInputElement>(null);
  const target = useRef<Target | null>(null);

  const dirty =
    JSON.stringify({ heroImages, hidden, logo }) !==
    JSON.stringify({
      heroImages: media.heroImages,
      hidden: media.hiddenHeroImages,
      logo: media.logo,
    });
  const full = heroImages.length >= MAX_HERO_IMAGES;
  const hiddenFull = hidden.length >= MAX_HIDDEN_HERO_IMAGES;

  function pick(next: Target) {
    target.current = next;
    setUploadError(null);
    fileInput.current?.click();
  }

  async function onFile(file: File | undefined) {
    const chosen = target.current;
    if (!file || !chosen) return;
    const label =
      chosen.kind === "LOGO"
        ? "logo"
        : chosen.index === null
          ? "hero-new"
          : `${chosen.list === "shown" ? "hero" : "hidden"}-${chosen.index}`;
    setUploading(label);
    setResult(null);

    const outcome = await upload(chosen.kind, file);
    setUploading(null);
    if ("error" in outcome) {
      setUploadError({ kind: chosen.kind, message: outcome.error });
      return;
    }

    if (chosen.kind === "LOGO") {
      setLogo(outcome.url);
    } else if (chosen.index === null) {
      setHeroImages((images) => [...images, outcome.url].slice(0, MAX_HERO_IMAGES));
    } else {
      const index = chosen.index;
      const setList = chosen.list === "shown" ? setHeroImages : setHidden;
      setList((images) => images.map((src, i) => (i === index ? outcome.url : src)));
    }
  }

  /** Off the homepage but kept: moves to the end of the hidden list. */
  function hide(index: number) {
    const src = heroImages[index];
    if (src === undefined || hiddenFull) return;
    setConfirming(null);
    setHeroImages((images) => images.filter((_, i) => i !== index));
    setHidden((images) => [...images, src]);
  }

  /** Back on the homepage, at the end of the slideshow. */
  function show(index: number) {
    const src = hidden[index];
    if (src === undefined || full) return;
    setConfirming(null);
    setHidden((images) => images.filter((_, i) => i !== index));
    setHeroImages((images) => [...images, src]);
  }

  /** Deleted for good once saved: the upload is swept, unlike a hidden image. */
  function remove(list: "shown" | "hidden", index: number) {
    setConfirming(null);
    const setList = list === "shown" ? setHeroImages : setHidden;
    setList((images) => images.filter((_, i) => i !== index));
  }

  /** "Remove", then "Yes, delete it" to its right, so a double-click cannot carry through. */
  function removeButtons(list: "shown" | "hidden", index: number) {
    const key: Confirming = list === "shown" ? `hero-${index}` : `hidden-${index}`;
    const name = list === "shown" ? `image ${index + 1}` : `hidden image ${index + 1}`;
    return (
      <>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={confirming === key ? `Keep ${name}` : `Remove ${name}`}
          onClick={() => setConfirming((c) => (c === key ? null : key))}
        >
          {confirming === key ? "Keep it" : "Remove"}
        </Button>
        {confirming === key && (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            aria-label={`Yes, delete ${name}`}
            onClick={() => remove(list, index)}
          >
            Yes, delete it
          </Button>
        )}
      </>
    );
  }

  function move(index: number, by: -1 | 1) {
    setConfirming(null);
    setHeroImages((images) => {
      const next = [...images];
      const [item] = next.splice(index, 1);
      if (item !== undefined) next.splice(index + by, 0, item);
      return next;
    });
  }

  function save() {
    setResult(null);
    setConfirming(null);
    startTransition(async () => {
      const outcome = await saveSiteMediaAction({ heroImages, hiddenHeroImages: hidden, logo });
      setResult(outcome);
      router.refresh();
    });
  }

  function restore() {
    setResult(null);
    startTransition(async () => {
      const outcome = await resetSiteMediaAction();
      setResult(outcome);
      setConfirming(null);
      router.refresh();
    });
  }

  const message = result ? (result.ok ? result.message : result.error) : "";
  const status = (
    <>
      {dirty && !pending && (
        <p className="text-foreground text-sm font-medium">
          You have unsaved changes. The website changes when you save.
        </p>
      )}
      {result && (
        <p
          aria-hidden="true"
          className={result.ok ? "text-foreground text-sm" : "text-destructive text-sm"}
        >
          {message}
        </p>
      )}
    </>
  );

  const actions = (
    <div className="flex flex-wrap items-center gap-3">
      <Button type="button" onClick={save} disabled={pending || uploading !== null}>
        {pending ? "Saving…" : "Save changes"}
      </Button>
      {customised && (
        <>
          <Button
            type="button"
            variant="ghost"
            disabled={pending}
            onClick={() => setConfirming((c) => (c === "reset" ? null : "reset"))}
          >
            {confirming === "reset" ? "Keep my images" : "Restore original images"}
          </Button>
          {/* To the right of the button that armed it, so a double-click
              cannot carry through. */}
          {confirming === "reset" && (
            <Button type="button" variant="destructive" disabled={pending} onClick={restore}>
              Yes, restore the originals
            </Button>
          )}
        </>
      )}
    </div>
  );

  return (
    <div className="flex flex-col gap-8">
      {/* One picker for every button, pointed at a slot just before it opens. */}
      <input
        ref={fileInput}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const file = e.target.files?.[0];
          // Cleared so picking the same file twice in a row still fires.
          e.target.value = "";
          void onFile(file);
        }}
      />

      <p aria-live="polite" className="sr-only">
        {uploading ? "Uploading image" : (uploadError?.message ?? message)}
      </p>

      <section className="border-border flex flex-col gap-5 rounded-lg border p-5">
        <div>
          <h2 className="text-foreground text-lg font-medium">Hero images</h2>
          <p className="text-muted-foreground mt-1 text-sm">
            The photographs behind the headline at the top of the homepage. They fade from one to
            the next, in this order. {heroImages.length} of {MAX_HERO_IMAGES} shown.
          </p>
        </div>

        <Spec
          title="Image size"
          lines={[
            `Recommended: ${HERO_SPEC.recommended.width} × ${HERO_SPEC.recommended.height} px, landscape (16:9).`,
            `Minimum: ${HERO_SPEC.minimum.width} × ${HERO_SPEC.minimum.height} px. Smaller or portrait (taller than wide) images are refused.`,
            "JPEG, PNG or WebP, up to 4 MB. Larger photos are scaled down automatically.",
            "Keep the person right of centre: the headline covers the left side, and phones show only the right-hand part of the photo.",
            "Avoid readable text, number plates and other businesses' logos.",
          ]}
        />

        {heroImages.length === 0 && (
          <p className="text-muted-foreground text-sm">
            No hero images. The homepage shows the headline on a plain dark background. Add an image
            to use a photograph.
          </p>
        )}

        <ol className="grid gap-4 sm:grid-cols-2">
          {heroImages.map((src, index) => (
            <li
              key={`${src}-${index}`}
              className="border-border flex flex-col gap-3 rounded-md border p-3"
            >
              <div className="bg-muted relative aspect-video overflow-hidden rounded">
                <Image
                  src={src}
                  unoptimized={isUploadedSiteImage(src)}
                  alt=""
                  fill
                  sizes="(min-width: 640px) 360px, 100vw"
                  className="object-cover"
                />
                {uploading === `hero-${index}` && (
                  <span className="bg-background/80 absolute inset-0 flex items-center justify-center text-sm">
                    Uploading…
                  </span>
                )}
              </div>
              <p className="text-foreground text-sm font-medium">
                Image {index + 1}
                {index === 0 && (
                  <span className="text-muted-foreground font-normal">
                    {" "}
                    (shown first, loads fastest)
                  </span>
                )}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={uploading !== null}
                  onClick={() => pick({ kind: "HERO", list: "shown", index })}
                >
                  Replace
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={index === 0}
                  aria-label={`Move image ${index + 1} earlier`}
                  onClick={() => move(index, -1)}
                >
                  Move earlier
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={index === heroImages.length - 1}
                  aria-label={`Move image ${index + 1} later`}
                  onClick={() => move(index, 1)}
                >
                  Move later
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={hiddenFull}
                  aria-label={`Hide image ${index + 1}`}
                  onClick={() => hide(index)}
                >
                  Hide
                </Button>
                {removeButtons("shown", index)}
              </div>
            </li>
          ))}
        </ol>
        {hiddenFull && heroImages.length > 0 && (
          <p className="text-muted-foreground text-sm">
            The hidden list is full ({MAX_HIDDEN_HERO_IMAGES}). Remove a hidden image to hide
            another.
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={full || uploading !== null}
            onClick={() => pick({ kind: "HERO", list: "shown", index: null })}
          >
            {uploading === "hero-new" ? "Uploading…" : "Add a hero image"}
          </Button>
          {full && (
            <p className="text-muted-foreground text-sm">
              Maximum of {MAX_HERO_IMAGES} shown. Hide or remove one to add another.
            </p>
          )}
        </div>
        {uploadError?.kind === "HERO" && (
          <p className="text-destructive text-sm">{uploadError.message}</p>
        )}

        {hidden.length > 0 && (
          <div className="border-border flex flex-col gap-4 border-t pt-5">
            <div>
              <h3 className="text-foreground text-base font-medium">Hidden images</h3>
              <p className="text-muted-foreground mt-1 text-sm">
                Kept, but not shown on the website. {hidden.length} of {MAX_HIDDEN_HERO_IMAGES}{" "}
                hidden.
              </p>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2">
              {hidden.map((src, index) => (
                <li
                  key={`${src}-${index}`}
                  className="border-border flex flex-col gap-3 rounded-md border border-dashed p-3"
                >
                  <div className="bg-muted relative aspect-video overflow-hidden rounded">
                    <Image
                      src={src}
                      unoptimized={isUploadedSiteImage(src)}
                      alt=""
                      fill
                      sizes="(min-width: 640px) 360px, 100vw"
                      className="object-cover opacity-50 grayscale"
                    />
                    {uploading === `hidden-${index}` && (
                      <span className="bg-background/80 absolute inset-0 flex items-center justify-center text-sm">
                        Uploading…
                      </span>
                    )}
                  </div>
                  <p className="text-muted-foreground text-sm font-medium">
                    Hidden image {index + 1}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={full}
                      aria-label={`Show hidden image ${index + 1} on the website`}
                      onClick={() => show(index)}
                    >
                      Show on website
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={uploading !== null}
                      aria-label={`Replace hidden image ${index + 1}`}
                      onClick={() => pick({ kind: "HERO", list: "hidden", index })}
                    >
                      Replace
                    </Button>
                    {removeButtons("hidden", index)}
                  </div>
                </li>
              ))}
            </ul>
            {full && (
              <p className="text-muted-foreground text-sm">
                {MAX_HERO_IMAGES} images are already shown. Hide or remove one to show a hidden
                image.
              </p>
            )}
          </div>
        )}
      </section>

      <section className="border-border flex flex-col gap-5 rounded-lg border p-5">
        <div>
          <h2 className="text-foreground text-lg font-medium">Logo</h2>
          <p className="text-muted-foreground mt-1 text-sm">
            Shown beside the business name in the header and footer of every page.
          </p>
        </div>

        <Spec
          title="Logo size"
          lines={[
            `Recommended: ${LOGO_SPEC.recommended.width} × ${LOGO_SPEC.recommended.height} px, square.`,
            `Minimum: ${LOGO_SPEC.minimum.width} × ${LOGO_SPEC.minimum.height} px.`,
            "PNG or WebP with a transparent or white background, up to 4 MB. JPEG works but cannot be transparent.",
            "It appears small (44 px in the header, 56 px in the footer) on a white square, so use the round mark or symbol, not a logo with lots of text. A logo that isn't square gets white space around it.",
          ]}
        />

        {logo ? (
          <div className="flex flex-wrap items-end gap-6">
            {/* The two sizes it is actually shown at, on the same white tile. */}
            {[44, 56].map((size) => (
              <div key={size} className="flex flex-col items-center gap-2">
                <span
                  className="border-border flex items-center justify-center overflow-hidden rounded-lg border bg-white"
                  style={{ width: size, height: size }}
                >
                  <Image
                    src={logo}
                    unoptimized={isUploadedSiteImage(logo)}
                    alt=""
                    width={size}
                    height={size}
                    className="size-full object-contain"
                  />
                </span>
                <span className="text-muted-foreground text-xs">
                  {size === 44 ? "Header" : "Footer"}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground text-sm">
            No logo uploaded. The header and footer show the “N” monogram.
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={uploading !== null}
            onClick={() => pick({ kind: "LOGO" })}
          >
            {uploading === "logo" ? "Uploading…" : logo ? "Replace logo" : "Add a logo"}
          </Button>
          {logo && (
            <>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setConfirming((c) => (c === "logo" ? null : "logo"))}
              >
                {confirming === "logo" ? "Keep the logo" : "Remove logo"}
              </Button>
              {confirming === "logo" && (
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => {
                    setLogo(null);
                    setConfirming(null);
                  }}
                >
                  Yes, remove it
                </Button>
              )}
            </>
          )}
        </div>
        {uploadError?.kind === "LOGO" && (
          <p className="text-destructive text-sm">{uploadError.message}</p>
        )}
      </section>

      <div className="flex flex-col gap-3">
        {actions}
        {status}
      </div>
    </div>
  );
}
