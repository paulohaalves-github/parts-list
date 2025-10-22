import "./globals.css";
import Header from "./components/Header";
import { Providers } from './components/Providers';

export const metadata = {
  title: "Parts Pree",
  description: "Separar peças dos Atendimentos",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <Header/>
          <main >  
            {children}
          </main>           
        </Providers>
      </body>
    </html>
  );
}
