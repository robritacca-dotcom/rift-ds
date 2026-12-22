'use client';

/**
 * The list block's page: the sample customers and the app shell around the
 * list (components/blocks/CustomerList.tsx). The changes here are kept for
 * the visit; send them to your server in `addCustomer`, `editCustomer` and
 * `removeCustomer`, and read your own rows in place of CUSTOMERS.
 */

import { useState } from 'react';
import { Button } from 'rift-ds/components/Button/Button';
import { formatMoney, sumDecimal } from 'rift-ds/format';
import { AppShell, PRODUCT_NAME } from '../../components/blocks/AppShell';
import { CustomerList, type Customer, type CustomerChange, type CustomerFigure } from '../../components/blocks/CustomerList';

const CURRENCY = 'USD';

const CUSTOMERS: Customer[] = [
  { id: 'c1', name: 'Alder & Finch', owner: 'Priya Shah', plan: 'business', status: 'active', monthly: '1840.00', renews: '2027-03-14', email: 'accounts@alderfinch.example' },
  { id: 'c2', name: 'Brightwater Clinic', owner: 'Sam Rivera', plan: 'team', status: 'active', monthly: '620.00', renews: '2027-01-08', email: 'office@brightwater.example' },
  { id: 'c3', name: 'Cedar Lane Books', owner: 'Jordan Lee', plan: 'starter', status: 'trial', monthly: '0.00', renews: '2027-01-02', email: 'hello@cedarlane.example' },
  { id: 'c4', name: 'Dunmore Freight', owner: 'Priya Shah', plan: 'business', status: 'past-due', monthly: '2210.00', renews: '2026-12-19', email: 'billing@dunmore.example' },
  { id: 'c5', name: 'Eastgate Studios', owner: 'Lee Chen', plan: 'team', status: 'active', monthly: '780.00', renews: '2027-05-21', email: 'studio@eastgate.example' },
  { id: 'c6', name: 'Fallow Farm', owner: 'Sam Rivera', plan: 'starter', status: 'paused', monthly: '45.00', renews: '2027-02-11', email: 'farm@fallow.example' },
  { id: 'c7', name: 'Granite Peak Gear', owner: 'Jordan Lee', plan: 'team', status: 'active', monthly: '540.00', renews: '2027-04-30', email: 'ops@granitepeak.example' },
  { id: 'c8', name: 'Harbour Dental', owner: 'Lee Chen', plan: 'starter', status: 'active', monthly: '90.00', renews: '2027-06-17', email: 'desk@harbourdental.example' },
];

/** The figures over the list, worked out from the rows so the two always agree. */
const figuresOf = (customers: Customer[]): CustomerFigure[] => {
  const paying = customers.filter((customer) => customer.status === 'active');
  const late = customers.filter((customer) => customer.status === 'past-due');
  return [
    { id: 'monthly', label: 'Monthly revenue', value: formatMoney(sumDecimal(paying.map((customer) => customer.monthly)), { currency: CURRENCY }) },
    { id: 'active', label: 'Active customers', value: String(paying.length) },
    { id: 'late', label: 'Past due', value: formatMoney(sumDecimal(late.map((customer) => customer.monthly)), { currency: CURRENCY }) },
  ];
};

export default function ListPage() {
  const [customers, setCustomers] = useState(CUSTOMERS);

  const addCustomer = () =>
    setCustomers((current) => [
      ...current,
      { id: `new-${current.length + 1}`, name: 'New customer', owner: 'Alex Morgan', plan: 'starter', status: 'trial', monthly: '0.00', renews: '2027-01-31', email: 'new@customer.example' },
    ]);
  const editCustomer = (id: string, change: CustomerChange) =>
    setCustomers((current) => current.map((customer) => (customer.id === id ? { ...customer, ...change } : customer)));
  const removeCustomer = (id: string) => setCustomers((current) => current.filter((customer) => customer.id !== id));

  return (
    <AppShell
      activeKey="customers"
      breadcrumb={[{ label: PRODUCT_NAME, href: '/' }, { label: 'Customers' }]}
      title="Customers"
      actions={<Button variant="primary" size="compact" label="Add customer" iconLeft="add" onClick={addCustomer} />}
    >
      <CustomerList
        customers={customers}
        figures={figuresOf(customers)}
        currency={CURRENCY}
        onEdit={editCustomer}
        onRemove={removeCustomer}
      />
    </AppShell>
  );
}
