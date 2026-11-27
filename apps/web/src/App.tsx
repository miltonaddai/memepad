import { Route, Routes } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { AllPage } from "@/pages/AllPage";
import { BookmarksPage } from "@/pages/BookmarksPage";
import { CoinPage } from "@/pages/CoinPage";
import { CreatePage } from "@/pages/CreatePage";
import { HistoryPage } from "@/pages/HistoryPage";
import { HotPage } from "@/pages/HotPage";
import { SearchPage } from "@/pages/SearchPage";
import { TrendingPage } from "@/pages/TrendingPage";

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<AllPage />} />
        <Route path="hot" element={<HotPage />} />
        <Route path="trending" element={<TrendingPage />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="create" element={<CreatePage />} />
        <Route path="coin/:address" element={<CoinPage />} />
        <Route path="history" element={<HistoryPage />} />
        <Route path="bookmarks" element={<BookmarksPage />} />
      </Route>
    </Routes>
  );
}
