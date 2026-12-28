import React, { useState } from "react";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Camera,
  Edit,
  MoreVertical,
  Plus,
  Search,
  Trash2,
  Loader2,
} from "lucide-react";

import { useData, Transaction, Category } from "@/contexts/DataContext";

import { BillCamera } from "@/components/BillCamera";
import { motion } from "framer-motion";
import { toast } from "sonner";

const categoryIcons: Record<Category, React.ReactNode> = {
  housing: "🏠",
  food: "🍔",
  transportation: "🚗",
  utilities: "💡",
  healthcare: "⚕️",
  entertainment: "🎬",
  shopping: "🛍️",
  personal: "👤",
  education: "🎓",
  debt: "💳",
  savings: "💰",
  income: "💵",
  other: "📦",
};

const Transactions = () => {
  const { transactions, addTransaction, updateTransaction, deleteTransaction } =
    useData();

  const [isAddingTransaction, setIsAddingTransaction] = useState(false);
  const [isEditingTransaction, setIsEditingTransaction] = useState(false);

  const [currentTransaction, setCurrentTransaction] =
    useState<Transaction | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  const [showCamera, setShowCamera] = useState(false);

  // Store actual image File instead of Base64
  const [capturedImage, setCapturedImage] = useState<File | null>(null);

  // Track OCR processing
  const [isOCRProcessing, setIsOCRProcessing] = useState(false);

  // Track form submission
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [newTransaction, setNewTransaction] = useState<
    Partial<Omit<Transaction, "id">>
  >({
    amount: 0,
    description: "",
    category: "other",
    date: new Date().toISOString().split("T")[0],
    type: "expense",
  });

  // ------------------------------------------------
  // Filter transactions
  // ------------------------------------------------

  const filteredTransactions = transactions.filter((transaction) => {
    const matchesSearch = transaction.description
      .toLowerCase()
      .includes(searchTerm.toLowerCase());

    const matchesCategory =
      categoryFilter === "all" || transaction.category === categoryFilter;

    const matchesType = typeFilter === "all" || transaction.type === typeFilter;

    return matchesSearch && matchesCategory && matchesType;
  });

  // ------------------------------------------------
  // Sort transactions
  // ------------------------------------------------

  const sortedTransactions = [...filteredTransactions].sort((a, b) => {
    return new Date(b.date).getTime() - new Date(a.date).getTime();
  });

  // ------------------------------------------------
  // BillCamera callbacks
  // ------------------------------------------------

  const handleImageCapture = (file: File | null) => {
    setCapturedImage(file);
  };

  const handleAmountDetected = (amount: number) => {
    if (amount <= 0) return;

    // If editing existing transaction
    if (isEditingTransaction && currentTransaction) {
      setCurrentTransaction((previous) => {
        if (!previous) return previous;

        return {
          ...previous,
          amount,
          type: "expense",
        };
      });
    } else {
      // If adding new transaction
      setNewTransaction((previous) => ({
        ...previous,
        amount,
        type: "expense",
      }));
    }
  };

  // ------------------------------------------------
  // Reset image and OCR state
  // ------------------------------------------------

  const resetImageState = () => {
    setCapturedImage(null);
    setIsOCRProcessing(false);
    setShowCamera(false);
  };

  // ------------------------------------------------
  // Add transaction
  // ------------------------------------------------

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isOCRProcessing) {
      toast.error("Please wait until bill processing finishes.");
      return;
    }

    const amount = Number(newTransaction.amount);

    if (
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !newTransaction.description?.trim() ||
      !newTransaction.category ||
      !newTransaction.date
    ) {
      toast.error("Please enter valid transaction details.");
      return;
    }

    try {
      setIsSubmitting(true);

      // Create multipart FormData
      const formData = new FormData();

      formData.append("amount", String(amount));
      formData.append("description", newTransaction.description.trim());
      formData.append("category", newTransaction.category);
      formData.append("date", newTransaction.date);
      formData.append("type", newTransaction.type || "expense");

      // Attach receipt image if available
      if (capturedImage) {
        formData.append("bill", capturedImage);
      }
      console.log("bill:", formData.get("bill"));
      // Send FormData to backend through DataContext
      await addTransaction(formData);

      // Reset form after successful submission
      setNewTransaction({
        amount: 0,
        description: "",
        category: "other",
        date: new Date().toISOString().split("T")[0],
        type: "expense",
      });

      resetImageState();
      setIsAddingTransaction(false);

      toast.success("Transaction added successfully");
    } catch (error) {
      console.error("Add transaction error:", error);
      toast.error("Failed to add transaction");
    } finally {
      setIsSubmitting(false);
    }
  };

  // ------------------------------------------------
  // Edit transaction
  // ------------------------------------------------

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentTransaction) return;

    if (isOCRProcessing) {
      toast.error("Please wait until bill processing finishes.");
      return;
    }

    const amount = Number(currentTransaction.amount);

    if (
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !currentTransaction.description?.trim() ||
      !currentTransaction.category ||
      !currentTransaction.date
    ) {
      toast.error("Please enter valid transaction details.");
      return;
    }

    try {
      setIsSubmitting(true);

      const formData = new FormData();

      formData.append("amount", String(amount));
      formData.append("description", currentTransaction.description.trim());
      formData.append("category", currentTransaction.category);
      formData.append("date", currentTransaction.date);
      formData.append("type", currentTransaction.type);

      if (capturedImage) {
        formData.append("bill", capturedImage);
      }

      await updateTransaction(currentTransaction.id, formData);

      setCurrentTransaction(null);
      resetImageState();
      setIsEditingTransaction(false);

      toast.success("Transaction updated successfully");
    } catch (error) {
      console.error("Update transaction error:", error);
      toast.error("Failed to update transaction");
    } finally {
      setIsSubmitting(false);
    }
  };

  // ------------------------------------------------
  // Delete transaction
  // ------------------------------------------------

  const handleDelete = async (id: string) => {
    try {
      await deleteTransaction(id);
      toast.success("Transaction deleted successfully");
    } catch (error) {
      console.error("Delete transaction error:", error);
      toast.error("Failed to delete transaction");
    }
  };

  // ------------------------------------------------
  // Edit button
  // ------------------------------------------------

  const handleEdit = (transaction: Transaction) => {
    setCurrentTransaction(transaction);
    setCapturedImage(null);
    setShowCamera(false);
    setIsEditingTransaction(true);
  };

  // ------------------------------------------------
  // Close dialogs
  // ------------------------------------------------

  const handleAddDialogChange = (open: boolean) => {
    if (isSubmitting || isOCRProcessing) return;

    setIsAddingTransaction(open);

    if (!open) {
      resetImageState();
    }
  };

  const handleEditDialogChange = (open: boolean) => {
    if (isSubmitting || isOCRProcessing) return;

    setIsEditingTransaction(open);

    if (!open) {
      setCurrentTransaction(null);
      resetImageState();
    }
  };

  // ------------------------------------------------
  // Reusable BillCamera component
  // ------------------------------------------------

  const renderBillCamera = () => (
    <div className="py-4">
      <BillCamera
        onCapture={handleImageCapture}
        onAmountDetected={handleAmountDetected}
        onProcessingChange={setIsOCRProcessing}
        onDone={() => setShowCamera(false)}
      />

      <div className="mt-4 flex justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={() => setShowCamera(false)}
          disabled={isOCRProcessing}
        >
          Back to Form
        </Button>
      </div>
    </div>
  );

  return (
    <Layout>
      <div className="space-y-8">
        {/* ========================================= */}
        {/* Page heading and dialogs */}
        {/* ========================================= */}

        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Transactions</h1>

            <p className="text-muted-foreground">
              View and manage all your transactions
            </p>
          </div>

          {/* ========================================= */}
          {/* Add transaction dialog */}
          {/* ========================================= */}

          <Dialog
            open={isAddingTransaction}
            onOpenChange={handleAddDialogChange}
          >
            <DialogTrigger asChild>
              <Button className="bg-pocket-purple hover:bg-pocket-vivid">
                <Plus className="mr-2 h-4 w-4" />
                Add Transaction
              </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Add New Transaction</DialogTitle>

                <DialogDescription>
                  {showCamera
                    ? "Take a photo of your bill or receipt"
                    : "Enter the details of your transaction or scan a bill"}
                </DialogDescription>
              </DialogHeader>

              {showCamera ? (
                renderBillCamera()
              ) : (
                <form onSubmit={handleAddSubmit}>
                  <div className="space-y-4 py-4">
                    {/* Transaction type */}
                    <div className="space-y-2">
                      <Label htmlFor="type">Transaction Type</Label>

                      <Select
                        value={newTransaction.type}
                        onValueChange={(value) =>
                          setNewTransaction((previous) => ({
                            ...previous,
                            type: value as "expense" | "income",
                          }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>

                        <SelectContent>
                          <SelectItem value="expense">Expense</SelectItem>

                          <SelectItem value="income">Income</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Amount */}
                    <div className="space-y-2">
                      <Label htmlFor="amount">Amount</Label>

                      <Input
                        id="amount"
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={newTransaction.amount ?? ""}
                        onChange={(e) =>
                          setNewTransaction((previous) => ({
                            ...previous,
                            amount:
                              e.target.value === ""
                                ? 0
                                : Number(e.target.value),
                          }))
                        }
                        required
                      />
                    </div>

                    {/* Description */}
                    <div className="space-y-2">
                      <Label htmlFor="description">Description</Label>

                      <Input
                        id="description"
                        value={newTransaction.description || ""}
                        onChange={(e) =>
                          setNewTransaction((previous) => ({
                            ...previous,
                            description: e.target.value,
                          }))
                        }
                        required
                      />
                    </div>

                    {/* Category */}
                    <div className="space-y-2">
                      <Label htmlFor="category">Category</Label>

                      <Select
                        value={newTransaction.category}
                        onValueChange={(value) =>
                          setNewTransaction((previous) => ({
                            ...previous,
                            category: value as Category,
                          }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>

                        <SelectContent>
                          {Object.entries(categoryIcons).map(
                            ([category, icon]) => (
                              <SelectItem key={category} value={category}>
                                <span className="inline-flex items-center">
                                  <span className="mr-2">{icon}</span>

                                  {category.charAt(0).toUpperCase() +
                                    category.slice(1)}
                                </span>
                              </SelectItem>
                            ),
                          )}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Date */}
                    <div className="space-y-2">
                      <Label htmlFor="date">Date</Label>

                      <Input
                        id="date"
                        type="date"
                        value={newTransaction.date || ""}
                        onChange={(e) =>
                          setNewTransaction((previous) => ({
                            ...previous,
                            date: e.target.value,
                          }))
                        }
                        required
                      />
                    </div>

                    {/* Scan bill */}
                    <div className="pt-2 space-y-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setShowCamera(true)}
                        className="w-full"
                      >
                        <Camera className="mr-2 h-4 w-4" />
                        Scan Bill or Receipt
                      </Button>

                      {capturedImage && (
                        <p className="text-sm text-green-600">
                          Receipt selected: {capturedImage.name}
                        </p>
                      )}
                    </div>
                  </div>

                  <DialogFooter>
                    <Button
                      type="submit"
                      disabled={isSubmitting || isOCRProcessing}
                      className="bg-pocket-purple hover:bg-pocket-vivid"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        "Add Transaction"
                      )}
                    </Button>
                  </DialogFooter>
                </form>
              )}
            </DialogContent>
          </Dialog>

          {/* ========================================= */}
          {/* Edit transaction dialog */}
          {/* ========================================= */}

          <Dialog
            open={isEditingTransaction}
            onOpenChange={handleEditDialogChange}
          >
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Edit Transaction</DialogTitle>

                <DialogDescription>
                  {showCamera
                    ? "Take a photo of your bill or receipt"
                    : "Update the details of your transaction"}
                </DialogDescription>
              </DialogHeader>

              {currentTransaction && (
                <>
                  {showCamera ? (
                    renderBillCamera()
                  ) : (
                    <form onSubmit={handleEditSubmit}>
                      <div className="space-y-4 py-4">
                        {/* Type */}
                        <div className="space-y-2">
                          <Label htmlFor="edit-type">Transaction Type</Label>

                          <Select
                            value={currentTransaction.type}
                            onValueChange={(value) =>
                              setCurrentTransaction((previous) =>
                                previous
                                  ? {
                                      ...previous,
                                      type: value as "expense" | "income",
                                    }
                                  : previous,
                              )
                            }
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select type" />
                            </SelectTrigger>

                            <SelectContent>
                              <SelectItem value="expense">Expense</SelectItem>

                              <SelectItem value="income">Income</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Amount */}
                        <div className="space-y-2">
                          <Label htmlFor="edit-amount">Amount</Label>

                          <Input
                            id="edit-amount"
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={currentTransaction.amount ?? ""}
                            onChange={(e) =>
                              setCurrentTransaction((previous) =>
                                previous
                                  ? {
                                      ...previous,
                                      amount:
                                        e.target.value === ""
                                          ? 0
                                          : Number(e.target.value),
                                    }
                                  : previous,
                              )
                            }
                            required
                          />
                        </div>

                        {/* Description */}
                        <div className="space-y-2">
                          <Label htmlFor="edit-description">Description</Label>

                          <Input
                            id="edit-description"
                            value={currentTransaction.description || ""}
                            onChange={(e) =>
                              setCurrentTransaction((previous) =>
                                previous
                                  ? {
                                      ...previous,
                                      description: e.target.value,
                                    }
                                  : previous,
                              )
                            }
                            required
                          />
                        </div>

                        {/* Category */}
                        <div className="space-y-2">
                          <Label htmlFor="edit-category">Category</Label>

                          <Select
                            value={currentTransaction.category}
                            onValueChange={(value) =>
                              setCurrentTransaction((previous) =>
                                previous
                                  ? {
                                      ...previous,
                                      category: value as Category,
                                    }
                                  : previous,
                              )
                            }
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select category" />
                            </SelectTrigger>

                            <SelectContent>
                              {Object.entries(categoryIcons).map(
                                ([category, icon]) => (
                                  <SelectItem key={category} value={category}>
                                    <span className="inline-flex items-center">
                                      <span className="mr-2">{icon}</span>

                                      {category.charAt(0).toUpperCase() +
                                        category.slice(1)}
                                    </span>
                                  </SelectItem>
                                ),
                              )}
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Date */}
                        <div className="space-y-2">
                          <Label htmlFor="edit-date">Date</Label>

                          <Input
                            id="edit-date"
                            type="date"
                            value={currentTransaction.date || ""}
                            onChange={(e) =>
                              setCurrentTransaction((previous) =>
                                previous
                                  ? {
                                      ...previous,
                                      date: e.target.value,
                                    }
                                  : previous,
                              )
                            }
                            required
                          />
                        </div>

                        {/* Existing receipt */}
                        {currentTransaction.billImageUrl && (
                          <div className="pt-2">
                            <p className="text-sm text-muted-foreground mb-2">
                              Current Receipt Image:
                            </p>

                            <div className="relative w-full h-40 mb-2">
                              <img
                                src={currentTransaction.billImageUrl}
                                alt="Receipt"
                                className="rounded-md object-cover w-full h-full"
                              />
                            </div>
                          </div>
                        )}

                        {/* Newly selected receipt */}
                        {capturedImage && (
                          <p className="text-sm text-green-600">
                            New receipt selected: {capturedImage.name}
                          </p>
                        )}

                        {/* Update receipt */}
                        <div className="pt-2">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setShowCamera(true)}
                            className="w-full"
                          >
                            <Camera className="mr-2 h-4 w-4" />

                            {currentTransaction.billImageUrl
                              ? "Update Receipt Image"
                              : "Add Receipt Image"}
                          </Button>
                        </div>
                      </div>

                      <DialogFooter>
                        <Button
                          type="submit"
                          disabled={isSubmitting || isOCRProcessing}
                          className="bg-pocket-purple hover:bg-pocket-vivid"
                        >
                          {isSubmitting ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Updating...
                            </>
                          ) : (
                            "Update Transaction"
                          )}
                        </Button>
                      </DialogFooter>
                    </form>
                  )}
                </>
              )}
            </DialogContent>
          </Dialog>
        </div>

        {/* ========================================= */}
        {/* Filters */}
        {/* ========================================= */}

        <Card>
          <CardHeader>
            <CardTitle>Filter Transactions</CardTitle>
          </CardHeader>

          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />

                <Input
                  placeholder="Search transactions..."
                  className="pl-8"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              {/* Category filter */}
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by category" />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>

                  {Object.entries(categoryIcons).map(([category, icon]) => (
                    <SelectItem key={category} value={category}>
                      <span className="inline-flex items-center">
                        <span className="mr-2">{icon}</span>

                        {category.charAt(0).toUpperCase() + category.slice(1)}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Type filter */}
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by type" />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>

                  <SelectItem value="expense">Expenses</SelectItem>

                  <SelectItem value="income">Income</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* ========================================= */}
        {/* Transactions table */}
        {/* ========================================= */}

        <Card>
          <CardHeader>
            <CardTitle>Transaction History</CardTitle>
          </CardHeader>

          <CardContent>
            {sortedTransactions.length > 0 ? (
              <div className="overflow-auto max-h-[500px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead className="w-[50px]" />
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {sortedTransactions.map((transaction) => (
                      <motion.tr
                        key={transaction.id}
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3 }}
                        className="group"
                      >
                        <TableCell>
                          {new Date(transaction.date).toLocaleDateString()}
                        </TableCell>

                        <TableCell className="font-medium">
                          {transaction.description}
                        </TableCell>

                        <TableCell>
                          <div className="flex items-center">
                            <span className="mr-2">
                              {categoryIcons[transaction.category] || "📦"}
                            </span>

                            {transaction.category.charAt(0).toUpperCase() +
                              transaction.category.slice(1)}
                          </div>
                        </TableCell>

                        <TableCell>
                          <span
                            className={`py-1 px-2 rounded-full text-xs font-medium ${
                              transaction.type === "income"
                                ? "bg-green-100 text-green-800"
                                : "bg-red-100 text-red-800"
                            }`}
                          >
                            {transaction.type.charAt(0).toUpperCase() +
                              transaction.type.slice(1)}
                          </span>
                        </TableCell>

                        <TableCell
                          className={`text-right font-medium ${
                            transaction.type === "income"
                              ? "text-green-600"
                              : "text-red-600"
                          }`}
                        >
                          {transaction.type === "income" ? "+" : "-"}

                          {new Intl.NumberFormat("en-US", {
                            style: "currency",
                            currency: "USD",
                          }).format(transaction.amount)}
                        </TableCell>

                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>

                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>

                              <DropdownMenuSeparator />

                              <DropdownMenuItem
                                onClick={() => handleEdit(transaction)}
                              >
                                <Edit className="mr-2 h-4 w-4" />
                                Edit
                              </DropdownMenuItem>

                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <DropdownMenuItem
                                    onSelect={(e) => e.preventDefault()}
                                  >
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Delete
                                  </DropdownMenuItem>
                                </AlertDialogTrigger>

                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>
                                      Delete Transaction
                                    </AlertDialogTitle>

                                    <AlertDialogDescription>
                                      Are you sure you want to delete this
                                      transaction? This action cannot be undone.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>

                                  <AlertDialogFooter>
                                    <AlertDialogCancel>
                                      Cancel
                                    </AlertDialogCancel>

                                    <AlertDialogAction
                                      onClick={() =>
                                        handleDelete(transaction.id)
                                      }
                                      className="bg-red-500 hover:bg-red-600"
                                    >
                                      Delete
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>

                              {/* View receipt */}
                              {transaction.billImageUrl && (
                                <DropdownMenuItem asChild>
                                  <a
                                    href={transaction.billImageUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                  >
                                    <Camera className="mr-2 h-4 w-4" />
                                    View Receipt
                                  </a>
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </motion.tr>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-10">
                <div className="inline-block rounded-full bg-gray-100 p-3 mb-4">
                  <Search className="h-6 w-6 text-gray-400" />
                </div>

                <h3 className="text-lg font-medium">No transactions found</h3>

                <p className="text-muted-foreground mt-1">
                  Try changing your search or filter criteria.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default Transactions;
