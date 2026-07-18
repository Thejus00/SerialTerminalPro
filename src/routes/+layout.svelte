<script>
  import '../app.css';
  import favicon from '$lib/assets/favicon.svg';
  import { page } from '$app/stores';
  import {
    Home, LayoutGrid, SlidersHorizontal, Terminal,
    Repeat, Code2, Info, Settings
  } from 'lucide-svelte';

  let { children } = $props();

  const navItems = [
    { label: 'Home', href: '/', icon: Home },
    { label: 'Dashboard', href: '/dashboard', icon: LayoutGrid },
    { label: 'Configuration', href: '/configuration', icon: SlidersHorizontal },
    { label: 'Communication', href: '/communication', icon: Terminal },
    { label: 'Autoresponder', href: '/autoresponder', icon: Repeat },
    { label: 'Scripting', href: '/scripting', icon: Code2 },
  ];

  const bottomItems = [
    { label: 'About', href: '/about', icon: Info },
    { label: 'Settings', href: '/settings', icon: Settings },
  ];
</script>

<svelte:head>
  <link rel="icon" href={favicon} />
</svelte:head>

<div class="flex h-screen bg-base-100 text-base-content font-sans">
  <aside class="w-[100px] bg-base-200 border-r border-base-300 flex flex-col justify-between py-4">
    <div>
      <div class="text-center mb-6">
        <div class="font-mono font-bold text-primary text-lg">S422</div>
        <div class="font-mono text-[10px] text-base-content/50">v2.1.0-stable</div>
      </div>
      <nav class="flex flex-col gap-1 px-2">
        {#each navItems as item}
          {@const active = $page.url.pathname === item.href}
          <a href={item.href} class="flex flex-col items-center gap-1 py-2 rounded-md text-[10px] transition-colors {active ? 'bg-primary text-primary-content' : 'text-base-content/70 hover:bg-base-300'}">
            <item.icon size={18} />
            <span>{item.label}</span>
          </a>
        {/each}
      </nav>
    </div>
    <nav class="flex flex-col gap-1 px-2">
      {#each bottomItems as item}
        {@const active = $page.url.pathname === item.href}
        <a href={item.href} class="flex flex-col items-center gap-1 py-2 rounded-md text-[10px] transition-colors {active ? 'bg-primary text-primary-content' : 'text-base-content/70 hover:bg-base-300'}">
          <item.icon size={18} />
          <span>{item.label}</span>
        </a>
      {/each}
    </nav>
  </aside>
  <main class="flex-1 overflow-y-auto">
    {@render children()}
  </main>
</div>