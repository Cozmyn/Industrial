import type {ButtonHTMLAttributes} from 'react';
import {Slot} from '@radix-ui/react-slot';
import {cva} from 'class-variance-authority';
import {clsx} from 'clsx';
import {twMerge} from 'tailwind-merge';
const variants=cva('action',{variants:{variant:{default:'primary',outline:'outline',danger:'danger'}},defaultVariants:{variant:'outline'}});
export function Button({asChild=false,variant='outline',className,...props}:ButtonHTMLAttributes<HTMLButtonElement>&{asChild?:boolean;variant?:'default'|'outline'|'danger'}){const C=asChild?Slot:'button';return <C className={twMerge(clsx(variants({variant}),className))} {...props}/>;}
