'use client';

import React from 'react';
import { useRouter } from 'next/navigation';

export default function BackButton() {
  const router = useRouter();

  const handleBack = () => {
    // 検索など外部から直接来た場合は履歴を戻るとサイト外に出てしまうため、
    // サイト内遷移の履歴があるときだけ戻り、なければ作品一覧へ行く
    const idx = (window.history.state as { idx?: number } | null)?.idx;
    if (typeof idx === 'number' && idx > 0) {
      router.back();
    } else {
      router.push('/works');
    }
  };

  return (
    <button
      onClick={handleBack}
      className="min-h-11 min-w-11 rounded-full bg-white/70 px-3 py-2 text-sm hover:bg-white transition-colors"
    >
      ← Back
    </button>
  );
}
