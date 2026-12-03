'use client';

import SiteMotion from './SiteMotion';
import LoadingScreen from './LoadingScreen';
import WorkNavigation from './WorkNavigation';
import { usePathname } from 'next/navigation';
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import dynamic from 'next/dynamic';
import { CursorProvider } from '@/context/CursorContext';
import { ScrollbarWidthProvider } from '@/context/ScrollbarWidthContext';

import { useTheme } from '@/context/ThemeContext';

const CustomCursor = dynamic(() => import("@/components/CustomCursor"), { ssr: false });
const ShadowAnimation = dynamic(() => import('./ShadowAnimation'), { ssr: false });

interface ClientLayoutProps {
  children: React.ReactNode;
}

export default function ClientLayout({ children }: ClientLayoutProps) {
  const pathname = usePathname();
  const isWorkDetailPage = pathname.startsWith('/works/') && pathname !== '/works';

  const { bgColor, textColor } = useTheme();

  return (
    <div className={`transition-colors duration-500 ${bgColor}`}>
      <ScrollbarWidthProvider> {/* Wrap with ScrollbarWidthProvider */}
        <CursorProvider>
          <LoadingScreen />
          <SiteMotion />
          <WorkNavigation />
          <CustomCursor />
          <Header textColor={textColor} />
          <div className={textColor}>
            {children}
          </div>
          
          {!isWorkDetailPage && (
            <ShadowAnimation>
              <Footer />
            </ShadowAnimation>
          )}
        </CursorProvider>
      </ScrollbarWidthProvider> {/* Close ScrollbarWidthProvider */}
    </div>
  );
}
