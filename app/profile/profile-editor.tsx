"use client";

import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { ProfileAvatar } from "@/components/profile-avatar";
import { saveProfile, searchPinManga } from "./actions";

type Pin = { reference: string; title: string; cover: string };
type Profile = { displayName: string; bio: string; avatar: string | null };

async function prepareAvatar(file: File) {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type))
    throw new Error("Choose a PNG, JPEG, or WebP image.");
  if (file.size > 5 * 1024 * 1024)
    throw new Error("Choose an image smaller than 5 MB.");
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser couldn’t prepare the image.");
    const side = Math.min(bitmap.width, bitmap.height);
    context.drawImage(
      bitmap,
      (bitmap.width - side) / 2,
      (bitmap.height - side) / 2,
      side,
      side,
      0,
      0,
      256,
      256
    );
    return canvas.toDataURL("image/webp", 0.85);
  } finally {
    bitmap.close();
  }
}

export function ProfileEditor({
  initial,
  initialPins,
}: {
  initial: Profile;
  initialPins: Pin[];
}) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(initial.displayName);
  const [bio, setBio] = useState(initial.bio);
  const [avatar, setAvatar] = useState(initial.avatar);
  const [avatarUpdate, setAvatarUpdate] = useState<string | null | undefined>(
    undefined
  );
  const [pins, setPins] = useState(initialPins);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Pin[]>([]);
  const [searched, setSearched] = useState(false);
  const [message, setMessage] = useState("");
  const [searchError, setSearchError] = useState("");
  const [pending, startTransition] = useTransition();
  const [searching, startSearch] = useTransition();
  const [preparing, setPreparing] = useState(false);
  const uploadVersion = useRef(0);
  const searchVersion = useRef(0);

  async function upload(file?: File) {
    if (!file) return;
    const version = ++uploadVersion.current;
    setPreparing(true);
    setMessage("");
    try {
      const image = await prepareAvatar(file);
      if (version === uploadVersion.current) {
        setAvatar(image);
        setAvatarUpdate(image);
      }
    } catch (error) {
      if (version === uploadVersion.current)
        setMessage(
          error instanceof Error
            ? error.message
            : "The image couldn’t be opened."
        );
    } finally {
      if (version === uploadVersion.current) setPreparing(false);
    }
  }

  function search() {
    const version = ++searchVersion.current;
    setSearchError("");
    startSearch(async () => {
      try {
        const result = await searchPinManga(query);
        if (version !== searchVersion.current) return;
        setSearched(true);
        if (result.error) {
          setSearchError(result.error);
          setResults([]);
        } else setResults(result.items ?? []);
      } catch {
        setSearchError("Manga search is unavailable. Please try again.");
      }
    });
  }

  function move(index: number, direction: number) {
    setPins((items) => {
      const next = [...items];
      [next[index], next[index + direction]] = [
        next[index + direction],
        next[index],
      ];
      return next;
    });
  }

  return (
    <section className="mt-5 max-w-2xl">
      <h2 className="sr-only">Edit profile</h2>
    <form
      method="post"
        className="space-y-6"
        onSubmit={(event) => {
          event.preventDefault();
          setMessage("");
          startTransition(async () => {
            try {
              const result = await saveProfile({
                displayName,
                bio,
                avatar: avatarUpdate,
                pins: pins.map((p) => p.reference),
              });
              if (result.error) {
                setMessage(result.error);
                return;
              }
              setAvatarUpdate(undefined);
              setMessage("Profile saved.");
              router.refresh();
            } catch {
              setMessage("Your profile couldn’t be saved. Please try again.");
            }
          });
        }}
      >
        <fieldset
          disabled={pending || preparing}
          className="space-y-5 disabled:opacity-60"
        >
          <legend className="sr-only">Profile details</legend>
          <div className="flex flex-wrap items-center gap-4">
            <ProfileAvatar image={avatar} name={displayName || "Reader"} />
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <label className="cursor-pointer rounded-lg border px-3 py-2 text-sm focus-within:ring-2 focus-within:ring-primary hover:bg-muted">
                  Change avatar
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    aria-label="Upload avatar"
                    className="sr-only normal-case placeholder:lowercase"
                    onChange={(event) => {
                      void upload(event.target.files?.[0]);
                      event.target.value = "";
                    }}
                  />
                </label>
                {avatar && (
                  <button
                    type="button"
                    className="text-sm text-muted-foreground underline"
                    onClick={() => {
                      uploadVersion.current++;
                      setPreparing(false);
                      setAvatar(null);
                      setAvatarUpdate(null);
                    }}
                  >
                    Remove avatar
                  </button>
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                PNG, JPEG, or WebP · up to 5 MB · square crop
              </p>
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block space-y-2">
              <span className="text-sm font-medium">Display name</span>
              <input
                aria-label="Display name"
                name="displayName"
                required
                maxLength={60}
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/40"
              />
              <span className="block text-sm text-muted-foreground">
                Your username and profile URL stay the same.
              </span>
            </label>
            <label className="block space-y-2">
              <span className="text-sm font-medium">Bio</span>
              <textarea
                aria-label="Bio"
                name="bio"
                maxLength={500}
                rows={3}
                value={bio}
                onChange={(event) => setBio(event.target.value)}
                className="w-full resize-y rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/40"
              />
              <span className="block text-right text-sm text-muted-foreground">
                {bio.length} / 500
              </span>
            </label>
          </div>
          <div className="space-y-4">
            <div className="flex justify-between gap-2">
              <div>
                <h3 className="text-sm font-medium">Pinned favorites</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Choose up to four manga for your public profile.
                </p>
              </div>
              <span className="text-sm text-muted-foreground">
                {pins.length} / 4
              </span>
            </div>
            {pins.length > 0 && (
              <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {pins.map((pin, index) => (
                  <li key={pin.reference} className="space-y-2">
                    <div className="relative aspect-[2/3] overflow-hidden rounded bg-muted">
                      <Image
                        src={pin.cover}
                        alt={pin.title}
                        fill
                        sizes="160px"
                        className="object-cover"
                      />
                    </div>
                    <p className="line-clamp-2 text-sm font-medium normal-case">
                      {pin.title}
                    </p>
                    <div className="flex justify-between">
                      <button
                        type="button"
                        disabled={index === 0}
                        aria-label={`Move ${pin.title} left`}
                        onClick={() => move(index, -1)}
                        className="rounded p-1.5 hover:bg-muted disabled:opacity-25"
                      >
                        <ArrowLeft className="size-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Unpin ${pin.title}`}
                        onClick={() =>
                          setPins(
                            pins.filter((p) => p.reference !== pin.reference)
                          )
                        }
                        className="rounded p-1.5 hover:bg-muted"
                      >
                        <X className="size-4" />
                      </button>
                      <button
                        type="button"
                        disabled={index === pins.length - 1}
                        aria-label={`Move ${pin.title} right`}
                        onClick={() => move(index, 1)}
                        className="rounded p-1.5 hover:bg-muted disabled:opacity-25"
                      >
                        <ArrowRight className="size-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ol>
            )}
            <div className="flex gap-2">
              <input
                aria-label="Find manga to pin"
                maxLength={100}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  searchVersion.current++;
                  setSearched(false);
                  setResults([]);
                  setSearchError("");
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    search();
                  }
                }}
                placeholder="Find a manga"
                className="min-w-0 flex-1 rounded-lg border bg-background px-3 py-2 text-sm"
              />
              <button
                type="button"
                disabled={searching || query.trim().length < 2}
                onClick={search}
                className="rounded-lg border px-3 py-2 text-sm hover:bg-muted disabled:opacity-50"
              >
                {searching ? "Searching…" : "Search"}
              </button>
            </div>
            {searchError && (
              <p role="alert" className="text-sm text-destructive">
                {searchError}
              </p>
            )}
            {searched && !searchError && !results.length && (
              <p className="text-sm text-muted-foreground">No manga found.</p>
            )}
            {results.length > 0 && (
              <ul className="divide-y rounded-lg border">
                {results.map((item) => {
                  const selected = pins.some(
                    (p) => p.reference === item.reference
                  );
                  return (
                    <li
                      key={item.reference}
                      className="flex items-center justify-between gap-3 p-3"
                    >
                      <p className="min-w-0 text-sm normal-case">
                        {item.title}
                      </p>
                      <button
                        type="button"
                        disabled={selected || pins.length >= 4}
                        aria-label={`Pin ${item.title}`}
                        onClick={() => setPins([...pins, item])}
                        className="shrink-0 rounded-md border px-3 py-1.5 text-sm disabled:opacity-40"
                      >
                        {selected ? "Pinned" : "Pin"}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </fieldset>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p
            role="status"
            aria-live="polite"
            className="text-sm text-muted-foreground"
          >
            {preparing ? "Preparing avatar…" : message}
          </p>
          <button
            type="submit"
            disabled={pending || preparing}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            {pending ? "Saving…" : "Save profile"}
          </button>
        </div>
      </form>
    </section>
  );
}
