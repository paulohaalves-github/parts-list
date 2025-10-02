import "./globals.css";
import Header from "./components/Header";
import { SessionProvider } from "next-auth/react";
import { Providers } from './components/providers';

export const metadata = {
  title: "Parts Pree",
  description: "Separar peças dos Atendimentos",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Header/>
        <main >  
          <Providers>
            {children}
          </Providers>           
        </main>
      </body>
    </html>
  );
}
