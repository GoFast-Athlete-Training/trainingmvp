"use client";

import { authFetch } from "@/components/AppProviders";
import { CatalogueAthleteSubmissions } from "@/components/training-manager/CatalogueAthleteSubmissions";
import { useCallback, useEffect, useState } from "react";

type PublishedStub = { title?: string; name?: string; workoutType: string };

export default function AthleteSubmissionsPage() {
  const [publishedItems, setPublishedItems] = useState<PublishedStub[]>([]);

  const loadPublished = useCallback(async () => {
    const res = await authFetch("/api/training/catalogue");
    const data = (await res.json()) as { items?: PublishedStub[] };
    if (res.ok) {
      setPublishedItems(data.items ?? []);
    }
  }, []);

  useEffect(() => {
    void loadPublished();
  }, [loadPublished]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Athlete submissions</h1>
        <p className="mt-1 text-gray-600">
          Review athlete-authored catalogue rows and promote copies into the published SOT.
        </p>
      </div>

      <CatalogueAthleteSubmissions
        publishedItems={publishedItems}
        onPromoted={() => void loadPublished()}
      />
    </div>
  );
}