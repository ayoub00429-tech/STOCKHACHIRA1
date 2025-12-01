"use client"

import { DialogTrigger } from "@/components/ui/dialog"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Label } from "@/components/ui/label"
import { Search, Plus, Check, X, Package, Filter, Trash2, AlertTriangle, History, Pencil, Hash } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"

type StockLog = {
  id: number
  productId: number
  productName: string
  reference: string
  previousQuantity: number
  newQuantity: number
  change: number
  date: string
}

type RestockLog = {
  id: number
  productId: number
  productName: string
  reference: string
  wentOutOfStockDate: string
  restockedDate: string | null
  restockedQuantity: number | null
  status: "out-of-stock" | "restocked"
}

type Product = {
  id: number
  name: string
  description: string
  reference: string
  category: string
  buyingPrice: number
  quantity: number
}

type NewProduct = Omit<Product, "id">

export default function InventoryPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [categories, setCategories] = useState<string[]>([
    "Brakes",
    "Engine",
    "Filters",
    "Suspension",
    "Electrical",
    "Body Parts",
    "Fluids",
  ])
  const [isCategoryDialogOpen, setIsCategoryDialogOpen] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState("")
  const [isOutOfStockOpen, setIsOutOfStockOpen] = useState(false)
  const [isStockLogOpen, setIsStockLogOpen] = useState(false)
  const [isRestockLogOpen, setIsRestockLogOpen] = useState(false)
  const [stockLogs, setStockLogs] = useState<StockLog[]>([])
  const [restockLogs, setRestockLogs] = useState<RestockLog[]>([])

  const [products, setProducts] = useState<Product[]>([
    {
      id: 1,
      name: "Brake Pads Set",
      description: "Premium ceramic brake pads for front wheels",
      reference: "BP-001-FR",
      category: "Brakes",
      buyingPrice: 45.99,
      quantity: 24,
    },
    {
      id: 2,
      name: "Oil Filter",
      description: "High-efficiency oil filter compatible with most engines",
      reference: "OF-125-ST",
      category: "Filters",
      buyingPrice: 12.5,
      quantity: 156,
    },
    {
      id: 3,
      name: "Spark Plugs",
      description: "Iridium spark plugs - set of 4",
      reference: "SP-404-IR",
      category: "Engine",
      buyingPrice: 28.75,
      quantity: 88,
    },
    {
      id: 4,
      name: "Air Filter",
      description: "Engine air filter",
      reference: "AF-200-ST",
      category: "Filters",
      buyingPrice: 15.0,
      quantity: 5,
    },
  ])

  const [searchTerm, setSearchTerm] = useState("")
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editQuantity, setEditQuantity] = useState<number>(0)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)

  const [newProduct, setNewProduct] = useState<NewProduct>({
    name: "",
    description: "",
    reference: "",
    category: categories[0] || "",
    buyingPrice: 0,
    quantity: 0,
  })

  const [isAddingCategory, setIsAddingCategory] = useState(false)
  const [customCategory, setCustomCategory] = useState("")

  const addProduct = () => {
    if (newProduct.name && newProduct.reference) {
      const product: Product = {
        id: Date.now(),
        ...newProduct,
      }
      setProducts([...products, product])
      setIsAddDialogOpen(false)
      setNewProduct({
        name: "",
        description: "",
        reference: "",
        category: "",
        buyingPrice: 0,
        quantity: 0,
      })
    }
  }

  const startEditQuantity = (product: Product) => {
    setEditingId(product.id)
    setEditQuantity(product.quantity)
    setEditingProduct(product)
  }

  const saveQuantity = () => {
    if (editingProduct && editQuantity !== editingProduct.quantity) {
      addStockLog(
        editingProduct.id,
        editingProduct.name,
        editingProduct.reference,
        editingProduct.quantity,
        editQuantity,
      )

      if (editingProduct.quantity === 0 && editQuantity > 0) {
        markAsRestocked(editingProduct.id, editQuantity)
      } else if (editQuantity === 0 && editingProduct.quantity > 0) {
        setRestockLogs((prev) => [
          ...prev,
          {
            id: Date.now(),
            productId: editingProduct.id,
            productName: editingProduct.name,
            reference: editingProduct.reference,
            wentOutOfStockDate: new Date().toISOString(),
            restockedDate: null,
            restockedQuantity: null,
            status: "out-of-stock",
          },
        ])
      }
    }
    setProducts(products.map((p) => (p.id === editingId ? { ...p, quantity: editQuantity } : p)))
    setEditingId(null)
    setEditingProduct(null)
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditQuantity(0)
    setEditingProduct(null)
  }

  const handleEditProduct = () => {
    if (editingProduct && editingProduct.name && editingProduct.reference) {
      const oldProduct = products.find((p) => p.id === editingProduct.id)
      if (oldProduct && oldProduct.quantity !== editingProduct.quantity) {
        addStockLog(
          editingProduct.id,
          editingProduct.name,
          editingProduct.reference,
          oldProduct.quantity,
          editingProduct.quantity,
        )
      }
      setProducts(products.map((p) => (p.id === editingProduct.id ? editingProduct : p)))
      setIsEditDialogOpen(false)
      setEditingProduct(null)
    }
  }

  const openEditDialog = (product: Product) => {
    setEditingProduct({ ...product })
    setIsEditDialogOpen(true)
  }

  const handleAddCategory = () => {
    if (customCategory.trim() && !categories.includes(customCategory.trim())) {
      const newCat = customCategory.trim()
      setCategories([...categories, newCat])
      if (isAddingCategory && editingProduct) {
        setEditingProduct({ ...editingProduct, category: newCat })
      } else if (isAddingCategory) {
        setNewProduct({ ...newProduct, category: newCat })
      }
      setCustomCategory("")
      setIsAddingCategory(false)
    }
  }

  const handleDeleteCategory = (categoryToDelete: string) => {
    const productsInCategory = products.filter((p) => p.category === categoryToDelete)
    if (productsInCategory.length > 0) {
      alert(
        `Cannot delete category "${categoryToDelete}" because ${productsInCategory.length} product(s) are using it.`,
      )
      return
    }
    setCategories(categories.filter((c) => c !== categoryToDelete))
    if (selectedCategory === categoryToDelete) {
      setSelectedCategory("all")
    }
  }

  const handleAddNewCategory = () => {
    if (newCategoryName.trim() && !categories.includes(newCategoryName.trim())) {
      setCategories([...categories, newCategoryName.trim()])
      setNewCategoryName("")
    }
  }

  const addStockLog = (productId: number, productName: string, reference: string, prevQty: number, newQty: number) => {
    const log: StockLog = {
      id: Math.max(...stockLogs.map((l) => l.id), 0) + 1,
      productId,
      productName,
      reference,
      previousQuantity: prevQty,
      newQuantity: newQty,
      change: newQty - prevQty,
      date: new Date().toISOString(),
    }
    setStockLogs([log, ...stockLogs])
  }

  const markAsRestocked = (productId: number, newQuantity: number) => {
    setRestockLogs((logs) =>
      logs.map((log) => {
        if (log.productId === productId && log.status === "out-of-stock") {
          return {
            ...log,
            restockedDate: new Date().toISOString(),
            restockedQuantity: newQuantity,
            status: "restocked" as const,
          }
        }
        return log
      }),
    )
  }

  const handleQuickRestock = (product: Product) => {
    const quantity = prompt(`Restock quantity for ${product.name}:`)
    if (quantity && !isNaN(Number(quantity)) && Number(quantity) > 0) {
      const newQuantity = Number(quantity)
      addStockLog(product.id, product.name, product.reference, product.quantity, newQuantity)
      setProducts(products.map((p) => (p.id === product.id ? { ...p, quantity: newQuantity } : p)))
    }
  }

  const filteredProducts =
    selectedCategory === "all"
      ? products.filter(
          (product) =>
            product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            product.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
            product.reference.toLowerCase().includes(searchTerm.toLowerCase()),
        )
      : products.filter(
          (product) =>
            product.category === selectedCategory &&
            (product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
              product.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
              product.reference.toLowerCase().includes(searchTerm.toLowerCase())),
        )

  const outOfStockProducts = products.filter((product) => product.quantity === 0)

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-foreground">HACHIRA PA - Stock Management</h1>
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={() => setIsRestockLogOpen(true)} className="gap-2">
                <Package className="h-4 w-4" />
                Restock Log
              </Button>
              <Button variant="outline" onClick={() => setIsStockLogOpen(true)} className="gap-2">
                <History className="h-4 w-4" />
                Stock Log
              </Button>
              <Button variant="outline" onClick={() => setIsOutOfStockOpen(true)} className="gap-2">
                <AlertTriangle className="h-4 w-4" />
                Out of Stock ({outOfStockProducts.length})
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Toolbar */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search by name, reference, or description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                <Filter className="mr-2 h-4 w-4" />
                {selectedCategory === "all" ? "All Categories" : selectedCategory}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>Filter by Category</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setSelectedCategory("all")}>All Categories</DropdownMenuItem>
              {categories.map((cat) => (
                <DropdownMenuItem key={cat} onClick={() => setSelectedCategory(cat)}>
                  {cat}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <Button variant="outline" onClick={() => setIsCategoryDialogOpen(true)}>
            Manage Categories
          </Button>

          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Product
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Add New Product</DialogTitle>
                <DialogDescription>Enter the details of the new auto part to add to inventory</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="name">Product Name*</Label>
                  <Input
                    id="name"
                    value={newProduct.name}
                    onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                    placeholder="e.g., Brake Pads Set"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="description">Description</Label>
                  <Input
                    id="description"
                    value={newProduct.description}
                    onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                    placeholder="Product description..."
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="reference">Reference*</Label>
                  <Input
                    id="reference"
                    value={newProduct.reference}
                    onChange={(e) => setNewProduct({ ...newProduct, reference: e.target.value })}
                    placeholder="e.g., BP-001-FR"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="category">Category</Label>
                  <Select
                    value={newProduct.category}
                    onValueChange={(value) => {
                      if (value === "__add_new__") {
                        setIsAddingCategory(true)
                      } else {
                        setNewProduct({ ...newProduct, category: value })
                      }
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat}
                        </SelectItem>
                      ))}
                      <SelectItem value="__add_new__" className="text-primary font-medium">
                        + Add New Category
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  {isAddingCategory && (
                    <div className="flex gap-2 mt-2">
                      <Input
                        placeholder="New category name"
                        value={customCategory}
                        onChange={(e) => setCustomCategory(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleAddCategory()
                          if (e.key === "Escape") {
                            setIsAddingCategory(false)
                            setCustomCategory("")
                          }
                        }}
                        autoFocus
                      />
                      <Button size="icon" variant="ghost" onClick={handleAddCategory}>
                        <Check className="h-4 w-4 text-green-600" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setIsAddingCategory(false)
                          setCustomCategory("")
                        }}
                      >
                        <X className="h-4 w-4 text-red-600" />
                      </Button>
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="price">Buying Price*</Label>
                    <Input
                      id="price"
                      type="number"
                      step="0.01"
                      value={newProduct.buyingPrice}
                      onChange={(e) => setNewProduct({ ...newProduct, buyingPrice: Number.parseFloat(e.target.value) })}
                      placeholder="0.00"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="quantity">Quantity*</Label>
                    <Input
                      id="quantity"
                      type="number"
                      value={newProduct.quantity}
                      onChange={(e) => setNewProduct({ ...newProduct, quantity: Number.parseInt(e.target.value) || 0 })}
                      placeholder="0"
                    />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={addProduct}>Add Product</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-card border border-border rounded-lg p-4">
            <p className="text-sm text-muted-foreground mb-1">Total Products</p>
            <p className="text-2xl font-bold text-foreground">{products.length}</p>
          </div>
          <div className="bg-card border border-border rounded-lg p-4">
            <p className="text-sm text-muted-foreground mb-1">Total Items in Stock</p>
            <p className="text-2xl font-bold text-foreground">
              {filteredProducts.reduce((sum, p) => sum + p.quantity, 0)}
            </p>
          </div>
          <div className="bg-card border border-border rounded-lg p-4">
            <p className="text-sm text-muted-foreground mb-1">Inventory Value</p>
            <p className="text-2xl font-bold text-foreground">
              ${filteredProducts.reduce((sum, p) => sum + p.buyingPrice * p.quantity, 0).toFixed(2)}
            </p>
          </div>
        </div>

        {/* Products Table */}
        <div className="bg-card border border-border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Buying Price</TableHead>
                <TableHead className="text-right">Quantity</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredProducts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No products found
                  </TableCell>
                </TableRow>
              ) : (
                filteredProducts.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell className="font-medium">{product.name}</TableCell>
                    <TableCell className="max-w-xs truncate text-muted-foreground">{product.description}</TableCell>
                    <TableCell className="font-mono text-sm">{product.reference}</TableCell>
                    <TableCell>
                      <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                        {product.category}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">${product.buyingPrice.toFixed(2)}</TableCell>
                    <TableCell className="text-right">
                      {editingId === product.id ? (
                        <div className="flex items-center gap-2">
                          <Input
                            type="number"
                            value={editQuantity}
                            onChange={(e) => setEditQuantity(Number(e.target.value))}
                            className="w-20"
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === "Enter") saveQuantity()
                              if (e.key === "Escape") cancelEdit()
                            }}
                          />
                          <Button size="sm" onClick={saveQuantity}>
                            ✓
                          </Button>
                          <Button size="sm" variant="outline" onClick={cancelEdit}>
                            ✕
                          </Button>
                        </div>
                      ) : (
                        <span className={Number(product.quantity) < 10 ? "text-destructive font-semibold" : ""}>
                          {product.quantity}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => startEditQuantity(product)}
                          className="h-8 w-8"
                          title="Quick Edit Quantity"
                        >
                          <Hash className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditDialog(product)}
                          className="h-8 w-8"
                          title="Edit Product"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </main>

      {/* Edit Product Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Product</DialogTitle>
            <DialogDescription>Update the product details</DialogDescription>
          </DialogHeader>
          {editingProduct && (
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-name">Product Name*</Label>
                <Input
                  id="edit-name"
                  value={editingProduct.name}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  placeholder="e.g., Brake Pads Set"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-description">Description</Label>
                <Input
                  id="edit-description"
                  value={editingProduct.description}
                  onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                  placeholder="Product description..."
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-reference">Reference*</Label>
                <Input
                  id="edit-reference"
                  value={editingProduct.reference}
                  onChange={(e) => setEditingProduct({ ...editingProduct, reference: e.target.value })}
                  placeholder="e.g., BP-001-FR"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-category">Category</Label>
                <Select
                  value={editingProduct.category}
                  onValueChange={(value) => {
                    if (value === "__add_new__") {
                      setIsAddingCategory(true)
                    } else {
                      setEditingProduct({ ...editingProduct, category: value })
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                    <SelectItem value="__add_new__" className="text-primary font-medium">
                      + Add New Category
                    </SelectItem>
                  </SelectContent>
                </Select>
                {isAddingCategory && (
                  <div className="flex gap-2 mt-2">
                    <Input
                      placeholder="New category name"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleAddNewCategory()
                      }}
                    />
                    <Button onClick={handleAddNewCategory}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add
                    </Button>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="edit-price">Buying Price*</Label>
                  <Input
                    id="edit-price"
                    type="number"
                    step="0.01"
                    value={editingProduct.buyingPrice}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, buyingPrice: Number.parseFloat(e.target.value) })
                    }
                    placeholder="0.00"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-quantity">Quantity*</Label>
                  <Input
                    id="edit-quantity"
                    type="number"
                    value={editingProduct.quantity}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, quantity: Number.parseInt(e.target.value) || 0 })
                    }
                    placeholder="0"
                  />
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleEditProduct}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Manage Categories Dialog */}
      <Dialog open={isCategoryDialogOpen} onOpenChange={setIsCategoryDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Manage Categories</DialogTitle>
            <DialogDescription>Add new categories or remove unused ones</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="space-y-2 mb-4">
              <Label>Add New Category</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="New category name"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleAddNewCategory()
                  }}
                />
                <Button onClick={handleAddNewCategory}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Existing Categories</Label>
              <div className="border rounded-lg divide-y max-h-[300px] overflow-y-auto">
                {categories.map((cat) => {
                  const productsUsingCategory = products.filter((p) => p.category === cat).length
                  return (
                    <div key={cat} className="flex items-center justify-between p-3 hover:bg-muted/50">
                      <div className="flex-1">
                        <p className="font-medium">{cat}</p>
                        <p className="text-sm text-muted-foreground">
                          {productsUsingCategory} product{productsUsingCategory !== 1 ? "s" : ""}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteCategory(cat)}
                        disabled={productsUsingCategory > 0}
                        title={productsUsingCategory > 0 ? "Cannot remove category with products" : "Remove category"}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setIsCategoryDialogOpen(false)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Restock Log Sheet */}
      <Sheet open={isRestockLogOpen} onOpenChange={setIsRestockLogOpen}>
        <SheetContent className="w-full sm:max-w-3xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Restock Log
            </SheetTitle>
            <SheetDescription>History of products that went out of stock and restocking status</SheetDescription>
          </SheetHeader>

          <div className="mt-6">
            {restockLogs.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No out-of-stock events recorded yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {restockLogs.map((log) => (
                  <Card key={log.id}>
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <CardTitle className="text-base">{log.productName}</CardTitle>
                          <CardDescription className="font-mono text-xs">Ref: {log.reference}</CardDescription>
                        </div>
                        <Badge variant={log.status === "restocked" ? "default" : "destructive"}>
                          {log.status === "restocked" ? "Restocked" : "Out of Stock"}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="h-4 w-4 text-destructive" />
                          <span className="text-muted-foreground">Out of stock:</span>
                          <span className="font-medium">
                            {new Date(log.wentOutOfStockDate).toLocaleString("en-US", {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        {log.status === "restocked" && log.restockedDate && (
                          <div className="flex items-center gap-2">
                            <Package className="h-4 w-4 text-primary" />
                            <span className="text-muted-foreground">Restocked:</span>
                            <span className="font-medium">
                              {new Date(log.restockedDate).toLocaleString("en-US", {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                            <span className="text-muted-foreground">({log.restockedQuantity} units)</span>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Out of Stock Sheet */}
      <Sheet open={isOutOfStockOpen} onOpenChange={setIsOutOfStockOpen}>
        <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Out of Stock Items
            </SheetTitle>
            <SheetDescription>
              {outOfStockProducts.length === 0
                ? "All items are in stock"
                : `${outOfStockProducts.length} item${outOfStockProducts.length !== 1 ? "s" : ""} currently out of stock`}
            </SheetDescription>
          </SheetHeader>

          <div className="mt-6 space-y-4">
            {outOfStockProducts.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No items out of stock</p>
              </div>
            ) : (
              outOfStockProducts.map((product) => (
                <Card key={product.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <CardTitle className="text-base">{product.name}</CardTitle>
                        <CardDescription className="font-mono text-xs">Ref: {product.reference}</CardDescription>
                      </div>
                      <span className="inline-flex items-center rounded-full bg-destructive/10 px-2.5 py-0.5 text-xs font-medium text-destructive">
                        Out of Stock
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-3">{product.description}</p>
                    <Button onClick={() => handleQuickRestock(product)} size="sm" className="w-full gap-2">
                      <Package className="h-4 w-4" />
                      Restock Item
                    </Button>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
