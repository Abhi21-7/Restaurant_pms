import { hash } from 'bcryptjs';
import {
  Bill,
  Category,
  Counter,
  Customer,
  MenuItem,
  Order,
  OrderItem,
  Payment,
  Reservation,
  Restaurant,
  Table,
  TableSlot,
  User,
  initModels,
  models,
} from '../models';
import { PAYMENT_MODES, type PaymentMode } from '../models/constants';
import { connectDatabase, disconnectDatabase } from '../repositories/database';
import { formatSequence } from '../utils/numbering';

const FORCE = process.argv.includes('--force');
const PASSWORD = 'Demo@1234';
const IST_OFFSET_MS = 330 * 60 * 1000;

const now = new Date();

function rand(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(items: readonly T[]): T {
  return items[rand(0, items.length - 1)];
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function istDateString(date: Date): string {
  const shifted = new Date(date.getTime() + IST_OFFSET_MS);
  return `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(
    shifted.getUTCDate(),
  )}`;
}

function addDays(dateString: string, days: number): string {
  const date = new Date(`${dateString}T00:00:00+05:30`);
  date.setUTCDate(date.getUTCDate() + days);
  return istDateString(date);
}

function istDateTime(dateString: string, hour: number, minute: number): Date {
  return new Date(`${dateString}T${pad(hour)}:${pad(minute)}:00+05:30`);
}

function timeFromMinutes(totalMinutes: number): string {
  return `${pad(Math.floor(totalMinutes / 60))}:${pad(totalMinutes % 60)}`;
}

function istMinutesNow(): number {
  const shifted = new Date(now.getTime() + IST_OFFSET_MS);
  return shifted.getUTCHours() * 60 + shifted.getUTCMinutes();
}

const today = istDateString(now);

const categoryDefs = [
  { name: 'Starters', description: 'Small plates to begin', sortOrder: 1 },
  { name: 'Main Course', description: 'House curries and biryanis', sortOrder: 2 },
  { name: 'Breads', description: 'Fresh from the tandoor', sortOrder: 3 },
  { name: 'Desserts', description: 'Traditional sweet endings', sortOrder: 4 },
  { name: 'Beverages', description: 'Chai, coffee and coolers', sortOrder: 5 },
];

const menuDefs: {
  category: string;
  name: string;
  description: string;
  priceRupees: number;
  isVeg: boolean;
  available: boolean;
  prepTimeMin: number;
}[] = [
  ['Starters', 'Paneer Tikka', 'Charred cottage cheese with mint chutney', 320, true, true, 20],
  ['Starters', 'Chicken Tikka', 'Yogurt-marinated chicken from the tandoor', 360, false, true, 25],
  ['Starters', 'Veg Spring Rolls', 'Crisp rolls with sweet chilli dip', 240, true, true, 15],
  ['Starters', 'Chilli Paneer', 'Cottage cheese tossed in chilli soy glaze', 300, true, true, 18],
  ['Starters', 'Tandoori Mushroom', 'Spiced mushrooms with smoked yoghurt', 280, true, true, 20],
  ['Starters', 'Fish Amritsari', 'Semolina-crusted river fish', 420, false, true, 25],
  ['Starters', 'Hara Bhara Kebab', 'Spinach and green pea patties', 260, true, true, 18],
  ['Starters', 'Chicken 65', 'Crisp chicken with curry leaf and chilli', 340, false, true, 20],
  ['Main Course', 'Butter Chicken', 'Tandoori chicken in silky tomato gravy', 420, false, true, 25],
  ['Main Course', 'Paneer Butter Masala', 'Cottage cheese in cashew tomato gravy', 340, true, true, 20],
  ['Main Course', 'Dal Makhani', 'Black lentils simmered overnight', 280, true, true, 20],
  ['Main Course', 'Kadai Chicken', 'Chicken with peppers and crushed spices', 390, false, true, 25],
  ['Main Course', 'Palak Paneer', 'Cottage cheese in smooth spinach gravy', 320, true, true, 20],
  ['Main Course', 'Rogan Josh', 'Slow-cooked mutton in Kashmiri chilli', 460, false, true, 30],
  ['Main Course', 'Chana Masala', 'Chickpeas with onion and tomato', 260, true, true, 18],
  ['Main Course', 'Malai Kofta', 'Cottage cheese dumplings in cream gravy', 330, true, false, 22],
  ['Main Course', 'Egg Curry', 'Boiled eggs in home-style masala', 290, false, true, 20],
  ['Main Course', 'Veg Biryani', 'Fragrant basmati with seasonal vegetables', 300, true, true, 25],
  ['Breads', 'Butter Naan', 'Soft naan brushed with butter', 60, true, true, 8],
  ['Breads', 'Garlic Naan', 'Naan with roasted garlic and coriander', 80, true, true, 8],
  ['Breads', 'Tandoori Roti', 'Whole wheat roti from the tandoor', 40, true, true, 7],
  ['Breads', 'Laccha Paratha', 'Layered crisp paratha', 70, true, true, 10],
  ['Breads', 'Missi Roti', 'Gram flour roti with onion', 55, true, true, 8],
  ['Breads', 'Cheese Naan', 'Naan stuffed with melted cheese', 110, true, true, 10],
  ['Breads', 'Kulcha', 'Amritsari-style leavened bread', 75, true, true, 8],
  ['Desserts', 'Gulab Jamun', 'Warm milk dumplings in rose syrup', 120, true, true, 10],
  ['Desserts', 'Rasmalai', 'Saffron milk with soft cheese discs', 140, true, true, 10],
  ['Desserts', 'Gajar Halwa', 'Carrot pudding with ghee and almonds', 150, true, true, 12],
  ['Desserts', 'Kulfi Falooda', 'Kulfi with rose falooda and nuts', 170, true, true, 10],
  ['Desserts', 'Brownie with Ice Cream', 'Warm brownie and vanilla ice cream', 190, true, false, 12],
  ['Beverages', 'Masala Chai', 'Assam tea with ginger and cardamom', 60, true, true, 5],
  ['Beverages', 'Filter Coffee', 'Strong South Indian filter coffee', 80, true, true, 5],
  ['Beverages', 'Sweet Lassi', 'Thick yogurt drink with sugar', 110, true, true, 5],
  ['Beverages', 'Fresh Lime Soda', 'Sweet or salted lime soda', 90, true, true, 5],
  ['Beverages', 'Mango Shake', 'Seasonal alphonso mango shake', 130, true, false, 7],
  ['Beverages', 'Bottled Water', 'Chilled packaged drinking water', 30, true, true, 2],
].map(([category, name, description, priceRupees, isVeg, available, prepTimeMin]) => ({
  category: category as string,
  name: name as string,
  description: description as string,
  priceRupees: priceRupees as number,
  isVeg: isVeg as boolean,
  available: available as boolean,
  prepTimeMin: prepTimeMin as number,
}));

const tableDefs = [
  { number: 1, capacity: 2, section: 'Indoor' },
  { number: 2, capacity: 4, section: 'Indoor' },
  { number: 3, capacity: 2, section: 'Indoor' },
  { number: 4, capacity: 4, section: 'Indoor' },
  { number: 5, capacity: 6, section: 'Family' },
  { number: 6, capacity: 6, section: 'Family' },
  { number: 7, capacity: 4, section: 'Family' },
  { number: 8, capacity: 6, section: 'Family' },
  { number: 9, capacity: 2, section: 'Outdoor' },
  { number: 10, capacity: 4, section: 'Outdoor' },
  { number: 11, capacity: 2, section: 'Outdoor' },
  { number: 12, capacity: 4, section: 'Outdoor' },
];

const userDefs = [
  { name: 'Aarav Mehta', email: 'admin@demo.food', role: 'ADMIN' },
  { name: 'Neha Sharma', email: 'waiter@demo.food', role: 'WAITER' },
  { name: 'Rohit Verma', email: 'kitchen@demo.food', role: 'KITCHEN' },
  { name: 'Priya Nair', email: 'cashier@demo.food', role: 'CASHIER' },
] as const;

const firstNames = [
  'Aarav', 'Vivaan', 'Aditya', 'Ishaan', 'Kabir', 'Rohan', 'Arjun', 'Karan',
  'Ananya', 'Diya', 'Meera', 'Sanya', 'Ira', 'Nisha', 'Kavya', 'Pooja',
  'Rajesh', 'Suresh', 'Amit', 'Vikram', 'Deepa', 'Lakshmi', 'Ritu', 'Farah',
  'Sameer', 'Imran', 'Anil', 'Sunil', 'Sneha', 'Riya', 'Tara', 'Neel',
  'Manish', 'Gaurav', 'Shreya', 'Aisha', 'Nikhil', 'Varun', 'Zoya', 'Dev',
];

const lastNames = [
  'Gupta', 'Sharma', 'Patel', 'Iyer', 'Nair', 'Reddy', 'Kapoor', 'Mehta',
  'Singh', 'Bose', 'Khan', 'Das', 'Rao', 'Joshi', 'Chopra', 'Menon',
  'Shah', 'Malhotra', 'Pillai', 'Kulkarni',
];

function shuffle<T>(items: T[]): T[] {
  return [...items].sort(() => Math.random() - 0.5);
}

async function seed(): Promise<void> {
  await connectDatabase();
  await initModels();

  const existingUsers = await User.countDocuments();

  if (existingUsers > 0 && !FORCE) {
    console.error(
      'Seed aborted: the database already has users. Re-run with --force to reset the demo data.',
    );
    return;
  }

  if (FORCE) {
    await Promise.all(models.map((model) => model.deleteMany({})));
    console.log('Cleared existing collections.');
  }

  const restaurantId = new Restaurant()._id;
  const passwordHash = await hash(PASSWORD, 10);

  await Restaurant.insertMany(
    [
      {
        _id: restaurantId,
        restaurantId,
        name: 'Demo Hotel Restaurant',
        taxPercent: 5,
        serviceChargePercent: 5,
        openTime: '12:00',
        closeTime: '23:00',
        slotMinutes: 30,
        reservationMinutes: 90,
        createdAt: now,
        updatedAt: now,
      },
    ],
    { timestamps: false },
  );

  const categories = categoryDefs.map((category) => ({
    _id: new Category()._id,
    restaurantId,
    name: category.name,
    description: category.description,
    sortOrder: category.sortOrder,
    active: true,
    createdAt: now,
    updatedAt: now,
  }));

  await Category.insertMany(categories, { timestamps: false });

  const categoryIdByName = new Map(
    categories.map((category) => [category.name, category._id]),
  );

  const menuItems = menuDefs.map((item) => ({
    _id: new MenuItem()._id,
    restaurantId,
    categoryId: categoryIdByName.get(item.category)!,
    name: item.name,
    description: item.description,
    pricePaise: item.priceRupees * 100,
    isVeg: item.isVeg,
    available: item.available,
    prepTimeMin: item.prepTimeMin,
    createdAt: now,
    updatedAt: now,
  }));

  await MenuItem.insertMany(menuItems, { timestamps: false });

  const tables = tableDefs.map((table) => ({
    _id: new Table()._id,
    restaurantId,
    number: table.number,
    capacity: table.capacity,
    section: table.section,
    active: true,
    qrToken: `${new Table()._id.toHexString()}${rand(10, 99)}`,
    createdAt: now,
    updatedAt: now,
  }));

  await Table.insertMany(tables, { timestamps: false });

  await User.insertMany(
    userDefs.map((user) => ({
      _id: new User()._id,
      restaurantId,
      name: user.name,
      email: user.email,
      passwordHash,
      role: user.role,
      active: true,
      createdAt: now,
      updatedAt: now,
    })),
    { timestamps: false },
  );

  const customers = Array.from({ length: 40 }, (_, index) => ({
    _id: new Customer()._id,
    restaurantId,
    name: `${firstNames[index % firstNames.length]} ${
      lastNames[(index * 7) % lastNames.length]
    }`,
    phone: `9000000${String(index).padStart(3, '0')}`,
    createdAt: now,
    updatedAt: now,
  }));

  await Customer.insertMany(customers, { timestamps: false });

  type PaidOrderSpec = {
    createdAt: Date;
    date: string;
    type: 'DINE_IN' | 'TAKEAWAY';
    table?: (typeof tables)[number];
    customer?: (typeof customers)[number];
    lines: { item: (typeof menuItems)[number]; quantity: number }[];
  };

  const paidSpecs: PaidOrderSpec[] = Array.from({ length: 150 }, () => {
    const date = addDays(today, -rand(0, 13));
    const createdAt = istDateTime(date, rand(12, 21), pick([0, 15, 30, 45]));
    const type: 'DINE_IN' | 'TAKEAWAY' =
      Math.random() < 0.72 ? 'DINE_IN' : 'TAKEAWAY';
    const lines = shuffle(menuItems)
      .slice(0, rand(1, 5))
      .map((item) => ({ item, quantity: rand(1, 3) }));

    return {
      createdAt,
      date,
      type,
      table: type === 'DINE_IN' ? pick(tables) : undefined,
      customer: Math.random() < 0.6 ? pick(customers) : undefined,
      lines,
    };
  }).sort((left, right) => left.createdAt.getTime() - right.createdAt.getTime());

  const orderDocs: Record<string, unknown>[] = [];
  const orderItemDocs: Record<string, unknown>[] = [];
  const billDocs: Record<string, unknown>[] = [];
  const paymentDocs: Record<string, unknown>[] = [];

  let orderSeq = 0;
  let invoiceSeq = 0;
  let receiptSeq = 0;

  for (const spec of paidSpecs) {
    orderSeq += 1;
    invoiceSeq += 1;
    receiptSeq += 1;

    const orderId = new Order()._id;
    const billId = new Bill()._id;
    let subtotal = 0;

    for (const line of spec.lines) {
      subtotal += line.item.pricePaise * line.quantity;
      orderItemDocs.push({
        _id: new OrderItem()._id,
        restaurantId,
        orderId,
        menuItemId: line.item._id,
        nameSnapshot: line.item.name,
        pricePaiseSnapshot: line.item.pricePaise,
        quantity: line.quantity,
        round: 1,
        status: 'SERVED',
        createdAt: spec.createdAt,
        updatedAt: spec.createdAt,
      });
    }

    const discountPaise = Math.random() < 0.15 ? Math.round(subtotal * 0.1) : 0;
    const servicePaise = Math.round((subtotal - discountPaise) * 0.05);
    const taxPaise = Math.round(
      (subtotal - discountPaise + servicePaise) * 0.05,
    );
    const totalPaise =
      subtotal - discountPaise + servicePaise + taxPaise;

    const billCreatedAt = new Date(
      spec.createdAt.getTime() + rand(20, 50) * 60 * 1000,
    );
    const paidAt = new Date(billCreatedAt.getTime() + rand(1, 20) * 60 * 1000);
    const mode = pick(PAYMENT_MODES) as PaymentMode;

    orderDocs.push({
      _id: orderId,
      restaurantId,
      orderNo: formatSequence('ORD', orderSeq),
      type: spec.type,
      ...(spec.table ? { tableId: spec.table._id } : {}),
      ...(spec.customer
        ? { customerName: spec.customer.name, phone: spec.customer.phone }
        : {}),
      status: 'PAID',
      createdAt: spec.createdAt,
      updatedAt: billCreatedAt,
    });

    billDocs.push({
      _id: billId,
      restaurantId,
      orderId,
      invoiceNo: formatSequence('INV', invoiceSeq),
      subtotalPaise: subtotal,
      discountPaise,
      servicePaise,
      taxPaise,
      totalPaise,
      issuedOn: spec.date,
      createdAt: billCreatedAt,
      updatedAt: billCreatedAt,
    });

    paymentDocs.push({
      _id: new Payment()._id,
      restaurantId,
      billId,
      amountPaise: totalPaise,
      mode,
      paidAt,
      receiptNo: formatSequence('RCPT', receiptSeq),
      createdAt: paidAt,
      updatedAt: paidAt,
    });
  }

  const openOrderSpecs: {
    createdAt: Date;
    table?: (typeof tables)[number];
    customer?: (typeof customers)[number];
    type: 'DINE_IN' | 'TAKEAWAY';
    lines: { item: (typeof menuItems)[number]; quantity: number; status: string }[];
  }[] = [
    {
      createdAt: new Date(now.getTime() - 15 * 60 * 1000),
      table: tables[0],
      type: 'DINE_IN',
      lines: [
        { item: menuItems[0], quantity: 1, status: 'NEW' },
        { item: menuItems[18], quantity: 2, status: 'NEW' },
        { item: menuItems[1], quantity: 1, status: 'PREPARING' },
      ],
    },
    {
      createdAt: new Date(now.getTime() - 32 * 60 * 1000),
      table: tables[4],
      type: 'DINE_IN',
      lines: [
        { item: menuItems[8], quantity: 1, status: 'PREPARING' },
        { item: menuItems[19], quantity: 4, status: 'PREPARING' },
        { item: menuItems[26], quantity: 2, status: 'READY' },
      ],
    },
    {
      createdAt: new Date(now.getTime() - 48 * 60 * 1000),
      table: tables[8],
      type: 'DINE_IN',
      lines: [
        { item: menuItems[10], quantity: 1, status: 'READY' },
        { item: menuItems[20], quantity: 2, status: 'SERVED' },
      ],
    },
    {
      createdAt: new Date(now.getTime() - 8 * 60 * 1000),
      type: 'TAKEAWAY',
      customer: customers[3],
      lines: [
        { item: menuItems[12], quantity: 1, status: 'NEW' },
        { item: menuItems[24], quantity: 3, status: 'PREPARING' },
      ],
    },
  ];

  for (const spec of openOrderSpecs) {
    orderSeq += 1;
    const orderId = new Order()._id;

    orderDocs.push({
      _id: orderId,
      restaurantId,
      orderNo: formatSequence('ORD', orderSeq),
      type: spec.type,
      ...(spec.table ? { tableId: spec.table._id } : {}),
      ...(spec.customer
        ? { customerName: spec.customer.name, phone: spec.customer.phone }
        : {}),
      status: 'OPEN',
      createdAt: spec.createdAt,
      updatedAt: spec.createdAt,
    });

    for (const line of spec.lines) {
      orderItemDocs.push({
        _id: new OrderItem()._id,
        restaurantId,
        orderId,
        menuItemId: line.item._id,
        nameSnapshot: line.item.name,
        pricePaiseSnapshot: line.item.pricePaise,
        quantity: line.quantity,
        round: 1,
        status: line.status,
        createdAt: spec.createdAt,
        updatedAt: spec.createdAt,
      });
    }
  }

  const reservationDocs: Record<string, unknown>[] = [];
  const slotDocs: Record<string, unknown>[] = [];
  const usedSlots = new Set<string>();
  const minutesNow = istMinutesNow();
  let reservationSeq = 0;

  function findSchedule(preferToday: boolean) {
    for (let attempt = 0; attempt < 200; attempt += 1) {
      const dayOffset =
        preferToday && attempt < 100 ? 0 : rand(1, 6);
      const date = addDays(today, dayOffset);
      const startMinutes = 12 * 60 + rand(0, 18) * 30;

      if (dayOffset === 0 && startMinutes <= minutesNow + 45) continue;

      const slotTimes = [startMinutes, startMinutes + 30, startMinutes + 60].map(
        timeFromMinutes,
      );
      const table = pick(tables);
      const keys = slotTimes.map(
        (slot) => `${table._id.toHexString()}|${date}|${slot}`,
      );

      if (keys.some((key) => usedSlots.has(key))) continue;

      keys.forEach((key) => usedSlots.add(key));

      return {
        date,
        startTime: timeFromMinutes(startMinutes),
        endTime: timeFromMinutes(startMinutes + 90),
        slots: slotTimes,
        table,
      };
    }

    throw new Error('Unable to find a free reservation slot');
  }

  for (let index = 0; index < 10; index += 1) {
    reservationSeq += 1;
    const schedule = findSchedule(index < 3);
    const partySize = rand(2, schedule.table.capacity);

    reservationDocs.push({
      _id: new Reservation()._id,
      restaurantId,
      reservationNo: formatSequence('RES', reservationSeq),
      tableId: schedule.table._id,
      customerName: pick(customers).name,
      phone: pick(customers).phone,
      date: schedule.date,
      startTime: schedule.startTime,
      endTime: schedule.endTime,
      partySize,
      status: 'CONFIRMED',
      createdAt: now,
      updatedAt: now,
    });

    const reservationId = reservationDocs[reservationDocs.length - 1]._id;

    for (const slot of schedule.slots) {
      slotDocs.push({
        _id: new TableSlot()._id,
        restaurantId,
        tableId: schedule.table._id,
        date: schedule.date,
        slot,
        reservationId,
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  for (let index = 0; index < 2; index += 1) {
    reservationSeq += 1;
    const startMinutes = 12 * 60 + rand(0, 18) * 30;
    reservationDocs.push({
      _id: new Reservation()._id,
      restaurantId,
      reservationNo: formatSequence('RES', reservationSeq),
      tableId: pick(tables)._id,
      customerName: pick(customers).name,
      phone: pick(customers).phone,
      date: addDays(today, rand(1, 5)),
      startTime: timeFromMinutes(startMinutes),
      endTime: timeFromMinutes(startMinutes + 90),
      partySize: rand(2, 6),
      status: 'CANCELLED',
      createdAt: now,
      updatedAt: now,
    });
  }

  await Order.insertMany(orderDocs, { timestamps: false });
  await OrderItem.insertMany(orderItemDocs, { timestamps: false });
  await Bill.insertMany(billDocs, { timestamps: false });
  await Payment.insertMany(paymentDocs, { timestamps: false });
  await Reservation.insertMany(reservationDocs, { timestamps: false });
  await TableSlot.insertMany(slotDocs, { timestamps: false });

  await Counter.insertMany(
    [
      ['order', orderSeq],
      ['invoice', invoiceSeq],
      ['receipt', receiptSeq],
      ['reservation', reservationSeq],
    ].map(([key, seq]) => ({
      _id: new Counter()._id,
      restaurantId,
      key: key as 'order' | 'invoice' | 'receipt' | 'reservation',
      seq: seq as number,
      createdAt: now,
      updatedAt: now,
    })),
    { timestamps: false },
  );

  console.log('Seed complete.');
  console.log(`Restaurant: Demo Hotel Restaurant (${restaurantId.toHexString()})`);
  console.log(`Categories: ${categories.length}`);
  console.log(`Menu items: ${menuItems.length}`);
  console.log(`Tables: ${tables.length}`);
  console.log(`Customers: ${customers.length}`);
  console.log(`Paid orders: ${paidSpecs.length}`);
  console.log(`Open orders: ${openOrderSpecs.length}`);
  console.log(`Reservations: ${reservationDocs.length}`);
  console.log('');
  console.log('Demo logins (password: Demo@1234)');
  for (const user of userDefs) {
    console.log(`  ${user.role.padEnd(8)} ${user.email}`);
  }
}

seed()
  .catch((error) => {
    console.error('Seed failed', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
