export interface FontOption {
  label: string;
  category: 'Kaligrafi' | 'Serif Mewah' | 'Editorial' | 'Sans Modern';
  value: string;
  sample: string;
}

export const DISPLAY_FONT_OPTIONS: FontOption[] = [
  {
    label: 'Playfair Display',
    category: 'Serif Mewah',
    value: '"Playfair Display", Georgia, serif',
    sample: 'Klasik & Romantis',
  },
  {
    label: 'Cormorant Garamond',
    category: 'Editorial',
    value: '"Cormorant Garamond", Georgia, serif',
    sample: 'Puitis & Halus',
  },
  {
    label: 'Great Vibes',
    category: 'Kaligrafi',
    value: '"Great Vibes", cursive',
    sample: 'Kaligrafi Romantis',
  },
  {
    label: 'Alex Brush',
    category: 'Kaligrafi',
    value: '"Alex Brush", cursive',
    sample: 'Skrip Kuas Elegan',
  },
  {
    label: 'Allura',
    category: 'Kaligrafi',
    value: '"Allura", cursive',
    sample: 'Kaligrafi Lembut',
  },
  {
    label: 'Parisienne',
    category: 'Kaligrafi',
    value: '"Parisienne", cursive',
    sample: 'Skrip Prancis Klasik',
  },
  {
    label: 'Sacramento',
    category: 'Kaligrafi',
    value: '"Sacramento", cursive',
    sample: 'Skrip Minimalis Estetik',
  },
  {
    label: 'Pinyon Script',
    category: 'Kaligrafi',
    value: '"Pinyon Script", cursive',
    sample: 'Kaligrafi Halus Formal',
  },
  {
    label: 'Italianno',
    category: 'Kaligrafi',
    value: '"Italianno", cursive',
    sample: 'Pena Italia Tipis Anggun',
  },
  {
    label: 'Petit Formal Script',
    category: 'Kaligrafi',
    value: '"Petit Formal Script", cursive',
    sample: 'Skrip Prancis Ramping',
  },
  {
    label: 'Beau Rivage',
    category: 'Kaligrafi',
    value: '"Beau Rivage", cursive',
    sample: 'Kaligrafi Modern Ringan',
  },
  {
    label: 'Herr Von Muellerhoff',
    category: 'Kaligrafi',
    value: '"Herr Von Muellerhoff", cursive',
    sample: 'Tanda Tangan Ultra Tipis',
  },
  {
    label: 'Mrs Saint Delafield',
    category: 'Kaligrafi',
    value: '"Mrs Saint Delafield", cursive',
    sample: 'Goresan Pena Mengalir',
  },
  {
    label: 'Qwigley',
    category: 'Kaligrafi',
    value: '"Qwigley", cursive',
    sample: 'Kaligrafi Ayunan Lembut',
  },
  {
    label: 'Tangerine',
    category: 'Kaligrafi',
    value: '"Tangerine", cursive',
    sample: 'Kaligrafi Vintage Ramping',
  },
  {
    label: 'Cinzel',
    category: 'Serif Mewah',
    value: '"Cinzel", Georgia, serif',
    sample: 'Agung & Kerajaan',
  },
  {
    label: 'Bodoni Moda',
    category: 'Editorial',
    value: '"Bodoni Moda", Georgia, serif',
    sample: 'Majalah Mode Vogue',
  },
  {
    label: 'Fraunces',
    category: 'Serif Mewah',
    value: '"Fraunces", Georgia, serif',
    sample: 'Hangat & Organik',
  },
  {
    label: 'Prata',
    category: 'Editorial',
    value: '"Prata", Georgia, serif',
    sample: 'Serif Minimalis Anggun',
  },
  {
    label: 'Marcellus',
    category: 'Editorial',
    value: '"Marcellus", Georgia, serif',
    sample: 'Klasik Mediterania',
  },
  {
    label: 'EB Garamond',
    category: 'Editorial',
    value: '"EB Garamond", Georgia, serif',
    sample: 'Sastra Klasik',
  },
  {
    label: 'Plus Jakarta Sans',
    category: 'Sans Modern',
    value: '"Plus Jakarta Sans", sans-serif',
    sample: 'Kontemporer Bersih',
  },
  {
    label: 'Poppins',
    category: 'Sans Modern',
    value: '"Poppins", sans-serif',
    sample: 'Geometris Modern',
  },
];

export const BODY_FONT_OPTIONS: FontOption[] = [
  {
    label: 'Plus Jakarta Sans',
    category: 'Sans Modern',
    value: '"Plus Jakarta Sans", sans-serif',
    sample: 'Bersih & Modern',
  },
  {
    label: 'Poppins',
    category: 'Sans Modern',
    value: '"Poppins", sans-serif',
    sample: 'Geometris & Jelas',
  },
  {
    label: 'DM Sans',
    category: 'Sans Modern',
    value: '"DM Sans", sans-serif',
    sample: 'Geometris Halus',
  },
  {
    label: 'Manrope',
    category: 'Sans Modern',
    value: '"Manrope", sans-serif',
    sample: 'Rapi & Kontemporer',
  },
  {
    label: 'Montserrat',
    category: 'Sans Modern',
    value: '"Montserrat", sans-serif',
    sample: 'Modern Terstruktur',
  },
  {
    label: 'Quicksand',
    category: 'Sans Modern',
    value: '"Quicksand", sans-serif',
    sample: 'Lembut & Ramah',
  },
  {
    label: 'Lora',
    category: 'Editorial',
    value: '"Lora", Georgia, serif',
    sample: 'Serif Baca Hangat',
  },
  {
    label: 'Source Serif 4',
    category: 'Editorial',
    value: '"Source Serif 4", Georgia, serif',
    sample: 'Editorial Nyaman',
  },
  {
    label: 'EB Garamond',
    category: 'Editorial',
    value: '"EB Garamond", Georgia, serif',
    sample: 'Klasik Sastra',
  },
  {
    label: 'Cormorant Garamond',
    category: 'Serif Mewah',
    value: '"Cormorant Garamond", Georgia, serif',
    sample: 'Romantis Ringan',
  },
  {
    label: 'Playfair Display',
    category: 'Serif Mewah',
    value: '"Playfair Display", Georgia, serif',
    sample: 'Elegan Formal',
  },
];
