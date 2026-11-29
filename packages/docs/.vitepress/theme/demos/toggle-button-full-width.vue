<script setup lang="ts">
import { ToggleButton } from "ropav";
</script>

<template>
  <div class="stack">
    <ToggleButton full-width>Follow</ToggleButton>
    <ToggleButton default-selected full-width variant="ghost">
      <template #default="{ isSelected }">{{ isSelected ? "Pinned" : "Pin" }}</template>
    </ToggleButton>
  </div>
</template>

<style scoped>
.stack {
  display: flex;
  width: 100%;
  max-width: var(--rp-container-sm);
  flex-direction: column;
  gap: calc(var(--rp-spacing) * 3);
}
</style>
