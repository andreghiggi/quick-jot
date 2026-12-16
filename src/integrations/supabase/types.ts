export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      accounts_payable: {
        Row: {
          amount: number
          balance: number
          cancel_reason: string | null
          canceled_at: string | null
          canceled_by: string | null
          category: string | null
          company_id: string
          created_at: string
          created_by: string | null
          description: string
          document_number: string | null
          due_date: string
          fine_amount: number
          id: string
          interest_amount: number
          issue_date: string
          notes: string | null
          origin_id: string | null
          origin_type: string | null
          paid_at: string | null
          status: string
          supplier_id: string | null
          tags: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          balance: number
          cancel_reason?: string | null
          canceled_at?: string | null
          canceled_by?: string | null
          category?: string | null
          company_id: string
          created_at?: string
          created_by?: string | null
          description: string
          document_number?: string | null
          due_date?: string
          fine_amount?: number
          id?: string
          interest_amount?: number
          issue_date?: string
          notes?: string | null
          origin_id?: string | null
          origin_type?: string | null
          paid_at?: string | null
          status?: string
          supplier_id?: string | null
          tags?: string[]
          updated_at?: string
        }
        Update: {
          amount?: number
          balance?: number
          cancel_reason?: string | null
          canceled_at?: string | null
          canceled_by?: string | null
          category?: string | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          description?: string
          document_number?: string | null
          due_date?: string
          fine_amount?: number
          id?: string
          interest_amount?: number
          issue_date?: string
          notes?: string | null
          origin_id?: string | null
          origin_type?: string | null
          paid_at?: string | null
          status?: string
          supplier_id?: string | null
          tags?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "accounts_payable_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accounts_payable_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      accounts_payable_payments: {
        Row: {
          amount: number
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          notes: string | null
          paid_at: string
          payable_id: string
          payment_method: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          paid_at?: string
          payable_id: string
          payment_method: string
          updated_at?: string
        }
        Update: {
          amount?: number
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          paid_at?: string
          payable_id?: string
          payment_method?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "accounts_payable_payments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accounts_payable_payments_payable_id_fkey"
            columns: ["payable_id"]
            isOneToOne: false
            referencedRelation: "accounts_payable"
            referencedColumns: ["id"]
          },
        ]
      }
      accounts_receivable: {
        Row: {
          amount: number
          balance: number
          cancel_reason: string | null
          canceled_at: string | null
          canceled_by: string | null
          company_id: string
          created_at: string
          created_by: string | null
          customer_document: string | null
          customer_id: string | null
          customer_name: string
          customer_phone: string | null
          document_number: string | null
          due_date: string
          fine_amount: number
          id: string
          interest_amount: number
          issue_date: string
          notes: string | null
          origin: string
          origin_id: string | null
          origin_type: string | null
          paid_at: string | null
          pdv_sale_id: string | null
          status: string
          tags: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          balance: number
          cancel_reason?: string | null
          canceled_at?: string | null
          canceled_by?: string | null
          company_id: string
          created_at?: string
          created_by?: string | null
          customer_document?: string | null
          customer_id?: string | null
          customer_name: string
          customer_phone?: string | null
          document_number?: string | null
          due_date?: string
          fine_amount?: number
          id?: string
          interest_amount?: number
          issue_date?: string
          notes?: string | null
          origin?: string
          origin_id?: string | null
          origin_type?: string | null
          paid_at?: string | null
          pdv_sale_id?: string | null
          status?: string
          tags?: string[]
          updated_at?: string
        }
        Update: {
          amount?: number
          balance?: number
          cancel_reason?: string | null
          canceled_at?: string | null
          canceled_by?: string | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          customer_document?: string | null
          customer_id?: string | null
          customer_name?: string
          customer_phone?: string | null
          document_number?: string | null
          due_date?: string
          fine_amount?: number
          id?: string
          interest_amount?: number
          issue_date?: string
          notes?: string | null
          origin?: string
          origin_id?: string | null
          origin_type?: string | null
          paid_at?: string | null
          pdv_sale_id?: string | null
          status?: string
          tags?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "accounts_receivable_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accounts_receivable_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accounts_receivable_pdv_sale_id_fkey"
            columns: ["pdv_sale_id"]
            isOneToOne: false
            referencedRelation: "pdv_sales"
            referencedColumns: ["id"]
          },
        ]
      }
      accounts_receivable_payments: {
        Row: {
          amount: number
          cash_register_id: string | null
          company_id: string
          created_at: string
          id: string
          notes: string | null
          operator_id: string | null
          paid_at: string
          payment_method_id: string | null
          payment_name: string
          receivable_id: string
          reversal_reason: string | null
          reversed_at: string | null
          reversed_by: string | null
          tef_control_number: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          cash_register_id?: string | null
          company_id: string
          created_at?: string
          id?: string
          notes?: string | null
          operator_id?: string | null
          paid_at?: string
          payment_method_id?: string | null
          payment_name: string
          receivable_id: string
          reversal_reason?: string | null
          reversed_at?: string | null
          reversed_by?: string | null
          tef_control_number?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          cash_register_id?: string | null
          company_id?: string
          created_at?: string
          id?: string
          notes?: string | null
          operator_id?: string | null
          paid_at?: string
          payment_method_id?: string | null
          payment_name?: string
          receivable_id?: string
          reversal_reason?: string | null
          reversed_at?: string | null
          reversed_by?: string | null
          tef_control_number?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "accounts_receivable_payments_cash_register_id_fkey"
            columns: ["cash_register_id"]
            isOneToOne: false
            referencedRelation: "cash_registers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accounts_receivable_payments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accounts_receivable_payments_payment_method_id_fkey"
            columns: ["payment_method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accounts_receivable_payments_receivable_id_fkey"
            columns: ["receivable_id"]
            isOneToOne: false
            referencedRelation: "accounts_receivable"
            referencedColumns: ["id"]
          },
        ]
      }
      accounts_renegotiations: {
        Row: {
          account_id: string
          account_type: string
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          new_amount: number
          new_due_date: string
          old_amount: number
          old_due_date: string
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          account_type: string
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          new_amount: number
          new_due_date: string
          old_amount: number
          old_due_date: string
          reason?: string | null
        }
        Update: {
          account_id?: string
          account_type?: string
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          new_amount?: number
          new_due_date?: string
          old_amount?: number
          old_due_date?: string
          reason?: string | null
        }
        Relationships: []
      }
      admin_settings: {
        Row: {
          asaas_env: string | null
          cnpj: string | null
          created_at: string
          email_comercial: string | null
          email_financeiro: string | null
          email_suporte: string | null
          endereco_bairro: string | null
          endereco_cep: string | null
          endereco_cidade: string | null
          endereco_complemento: string | null
          endereco_estado: string | null
          endereco_numero: string | null
          endereco_rua: string | null
          id: string
          inscricao_estadual: string | null
          inscricao_municipal: string | null
          logo_url: string | null
          nome_fantasia: string | null
          razao_social: string | null
          responsavel_cargo: string | null
          responsavel_cpf: string | null
          responsavel_email: string | null
          responsavel_nome: string | null
          responsavel_rg: string | null
          responsavel_telefone: string | null
          site: string | null
          telefone: string | null
          updated_at: string
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          asaas_env?: string | null
          cnpj?: string | null
          created_at?: string
          email_comercial?: string | null
          email_financeiro?: string | null
          email_suporte?: string | null
          endereco_bairro?: string | null
          endereco_cep?: string | null
          endereco_cidade?: string | null
          endereco_complemento?: string | null
          endereco_estado?: string | null
          endereco_numero?: string | null
          endereco_rua?: string | null
          id?: string
          inscricao_estadual?: string | null
          inscricao_municipal?: string | null
          logo_url?: string | null
          nome_fantasia?: string | null
          razao_social?: string | null
          responsavel_cargo?: string | null
          responsavel_cpf?: string | null
          responsavel_email?: string | null
          responsavel_nome?: string | null
          responsavel_rg?: string | null
          responsavel_telefone?: string | null
          site?: string | null
          telefone?: string | null
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          asaas_env?: string | null
          cnpj?: string | null
          created_at?: string
          email_comercial?: string | null
          email_financeiro?: string | null
          email_suporte?: string | null
          endereco_bairro?: string | null
          endereco_cep?: string | null
          endereco_cidade?: string | null
          endereco_complemento?: string | null
          endereco_estado?: string | null
          endereco_numero?: string | null
          endereco_rua?: string | null
          id?: string
          inscricao_estadual?: string | null
          inscricao_municipal?: string | null
          logo_url?: string | null
          nome_fantasia?: string | null
          razao_social?: string | null
          responsavel_cargo?: string | null
          responsavel_cpf?: string | null
          responsavel_email?: string | null
          responsavel_nome?: string | null
          responsavel_rg?: string | null
          responsavel_telefone?: string | null
          site?: string | null
          telefone?: string | null
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: []
      }
      backup_runs: {
        Row: {
          details: Json | null
          duration_ms: number | null
          error_message: string | null
          finished_at: string | null
          id: string
          rows_copied: number
          started_at: string
          status: string
          tables_processed: number
        }
        ComputedFields: never
        Insert: {
          details?: Json | null
          duration_ms?: number | null
          error_message?: string | null
          finished_at?: string | null
          id?: string
          rows_copied?: number
          started_at?: string
          status?: string
          tables_processed?: number
        }
        Update: {
          details?: Json | null
          duration_ms?: number | null
          error_message?: string | null
          finished_at?: string | null
          id?: string
          rows_copied?: number
          started_at?: string
          status?: string
          tables_processed?: number
        }
        Relationships: []
      }
      business_hours: {
        Row: {
          always_open: boolean
          close_time: string | null
          company_id: string
          created_at: string
          day_of_week: number
          id: string
          is_open: boolean
          open_time: string | null
          period_number: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          always_open?: boolean
          close_time?: string | null
          company_id: string
          created_at?: string
          day_of_week: number
          id?: string
          is_open?: boolean
          open_time?: string | null
          period_number?: number | null
          updated_at?: string
        }
        Update: {
          always_open?: boolean
          close_time?: string | null
          company_id?: string
          created_at?: string
          day_of_week?: number
          id?: string
          is_open?: boolean
          open_time?: string | null
          period_number?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_hours_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_settings: {
        Row: {
          end_hour: number
          id: string
          interval_seconds: number
          max_per_day: number
          start_hour: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          end_hour?: number
          id?: string
          interval_seconds?: number
          max_per_day?: number
          start_hour?: number
          updated_at?: string
        }
        Update: {
          end_hour?: number
          id?: string
          interval_seconds?: number
          max_per_day?: number
          start_hour?: number
          updated_at?: string
        }
        Relationships: []
      }
      carriers: {
        Row: {
          active: boolean
          address: string | null
          city: string | null
          company_id: string
          created_at: string
          document: string | null
          ibge_code: string | null
          id: string
          name: string
          neighborhood: string | null
          notes: string | null
          number: string | null
          phone: string | null
          rntc: string | null
          state: string | null
          state_registration: string | null
          updated_at: string
          vehicle_plate: string | null
          vehicle_state: string | null
          zip_code: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          address?: string | null
          city?: string | null
          company_id: string
          created_at?: string
          document?: string | null
          ibge_code?: string | null
          id?: string
          name: string
          neighborhood?: string | null
          notes?: string | null
          number?: string | null
          phone?: string | null
          rntc?: string | null
          state?: string | null
          state_registration?: string | null
          updated_at?: string
          vehicle_plate?: string | null
          vehicle_state?: string | null
          zip_code?: string | null
        }
        Update: {
          active?: boolean
          address?: string | null
          city?: string | null
          company_id?: string
          created_at?: string
          document?: string | null
          ibge_code?: string | null
          id?: string
          name?: string
          neighborhood?: string | null
          notes?: string | null
          number?: string | null
          phone?: string | null
          rntc?: string | null
          state?: string | null
          state_registration?: string | null
          updated_at?: string
          vehicle_plate?: string | null
          vehicle_state?: string | null
          zip_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "carriers_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      cash_movements: {
        Row: {
          amount: number
          cash_register_id: string
          company_id: string
          created_at: string
          created_by: string
          id: string
          reason: string | null
          type: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          cash_register_id: string
          company_id: string
          created_at?: string
          created_by: string
          id?: string
          reason?: string | null
          type: string
        }
        Update: {
          amount?: number
          cash_register_id?: string
          company_id?: string
          created_at?: string
          created_by?: string
          id?: string
          reason?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "cash_movements_cash_register_id_fkey"
            columns: ["cash_register_id"]
            isOneToOne: false
            referencedRelation: "cash_registers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_movements_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      cash_registers: {
        Row: {
          closed_at: string | null
          closed_by: string | null
          closing_amount: number | null
          company_id: string
          created_at: string | null
          difference: number | null
          expected_amount: number | null
          id: string
          notes: string | null
          opened_at: string | null
          opened_by: string
          opening_amount: number
          status: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          closed_by?: string | null
          closing_amount?: number | null
          company_id: string
          created_at?: string | null
          difference?: number | null
          expected_amount?: number | null
          id?: string
          notes?: string | null
          opened_at?: string | null
          opened_by: string
          opening_amount?: number
          status?: string
          updated_at?: string | null
        }
        Update: {
          closed_at?: string | null
          closed_by?: string | null
          closing_amount?: number | null
          company_id?: string
          created_at?: string | null
          difference?: number | null
          expected_amount?: number | null
          id?: string
          notes?: string | null
          opened_at?: string | null
          opened_by?: string
          opening_amount?: number
          status?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cash_registers_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          active: boolean | null
          animated: boolean
          company_id: string | null
          created_at: string
          display_order: number | null
          emoji: string | null
          id: string
          image_url: string | null
          menu_item: boolean
          name: string
          pdv_item: boolean
          print_description: boolean
          production_print: boolean | null
          swappable_in_order: boolean
          waiter_item: boolean
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          animated?: boolean
          company_id?: string | null
          created_at?: string
          display_order?: number | null
          emoji?: string | null
          id?: string
          image_url?: string | null
          menu_item?: boolean
          name: string
          pdv_item?: boolean
          print_description?: boolean
          production_print?: boolean | null
          swappable_in_order?: boolean
          waiter_item?: boolean
        }
        Update: {
          active?: boolean | null
          animated?: boolean
          company_id?: string | null
          created_at?: string
          display_order?: number | null
          emoji?: string | null
          id?: string
          image_url?: string | null
          menu_item?: boolean
          name?: string
          pdv_item?: boolean
          print_description?: boolean
          production_print?: boolean | null
          swappable_in_order?: boolean
          waiter_item?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "categories_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      category_print_stations: {
        Row: {
          category_id: string
          company_id: string
          created_at: string | null
          id: string
          station_id: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          company_id: string
          created_at?: string | null
          id?: string
          station_id: string
        }
        Update: {
          category_id?: string
          company_id?: string
          created_at?: string | null
          id?: string
          station_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "category_print_stations_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: true
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "category_print_stations_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "category_print_stations_station_id_fkey"
            columns: ["station_id"]
            isOneToOne: false
            referencedRelation: "print_stations"
            referencedColumns: ["id"]
          },
        ]
      }
      comanda_cards_allowed_companies: {
        Row: {
          company_id: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
        }
        Relationships: []
      }
      comanda_charges: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          expires_at: string
          finalized_at: string | null
          id: string
          sale_id: string | null
          status: string
          tab_ids: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          expires_at?: string
          finalized_at?: string | null
          id?: string
          sale_id?: string | null
          status?: string
          tab_ids: string[]
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string
          finalized_at?: string | null
          id?: string
          sale_id?: string | null
          status?: string
          tab_ids?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      comanda_pending_orders: {
        Row: {
          comanda_number: number | null
          company_id: string
          created_at: string
          id: string
          items: NonNullable<Json>
          production_ticket_html: string | null
          reason: string | null
          resolved_at: string | null
          resolved_by: string | null
          resolved_tab_id: string | null
          status: string
          table_id: string | null
          table_number: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          comanda_number?: number | null
          company_id: string
          created_at?: string
          id?: string
          items: NonNullable<Json>
          production_ticket_html?: string | null
          reason?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          resolved_tab_id?: string | null
          status?: string
          table_id?: string | null
          table_number?: number | null
          updated_at?: string
        }
        Update: {
          comanda_number?: number | null
          company_id?: string
          created_at?: string
          id?: string
          items?: NonNullable<Json>
          production_ticket_html?: string | null
          reason?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          resolved_tab_id?: string | null
          status?: string
          table_id?: string | null
          table_number?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      combo_categories: {
        Row: {
          category_id: string
          combo_id: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          combo_id: string
        }
        Update: {
          category_id?: string
          combo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "combo_categories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "combo_categories_combo_id_fkey"
            columns: ["combo_id"]
            isOneToOne: false
            referencedRelation: "combos"
            referencedColumns: ["id"]
          },
        ]
      }
      combo_items: {
        Row: {
          combo_id: string
          created_at: string
          display_order: number
          id: string
          product_id: string
          quantity: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          combo_id: string
          created_at?: string
          display_order?: number
          id?: string
          product_id: string
          quantity?: number
          updated_at?: string
        }
        Update: {
          combo_id?: string
          created_at?: string
          display_order?: number
          id?: string
          product_id?: string
          quantity?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "combo_items_combo_id_fkey"
            columns: ["combo_id"]
            isOneToOne: false
            referencedRelation: "combos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "combo_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      combos: {
        Row: {
          active: boolean
          cest: string | null
          cfop: string | null
          code: string | null
          company_id: string
          created_at: string
          description: string | null
          display_order: number
          fiscal_mode: string
          gtin: string | null
          id: string
          image_url: string | null
          menu_item: boolean
          name: string
          ncm: string | null
          pdv_item: boolean
          price: number
          tax_rule_id: string | null
          updated_at: string
          waiter_item: boolean
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          cest?: string | null
          cfop?: string | null
          code?: string | null
          company_id: string
          created_at?: string
          description?: string | null
          display_order?: number
          fiscal_mode?: string
          gtin?: string | null
          id?: string
          image_url?: string | null
          menu_item?: boolean
          name: string
          ncm?: string | null
          pdv_item?: boolean
          price?: number
          tax_rule_id?: string | null
          updated_at?: string
          waiter_item?: boolean
        }
        Update: {
          active?: boolean
          cest?: string | null
          cfop?: string | null
          code?: string | null
          company_id?: string
          created_at?: string
          description?: string | null
          display_order?: number
          fiscal_mode?: string
          gtin?: string | null
          id?: string
          image_url?: string | null
          menu_item?: boolean
          name?: string
          ncm?: string | null
          pdv_item?: boolean
          price?: number
          tax_rule_id?: string | null
          updated_at?: string
          waiter_item?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "combos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "combos_tax_rule_id_fkey"
            columns: ["tax_rule_id"]
            isOneToOne: false
            referencedRelation: "tax_rules"
            referencedColumns: ["id"]
          },
        ]
      }
      companies: {
        Row: {
          active: boolean | null
          address: string | null
          address_cep: string | null
          address_city: string | null
          address_complement: string | null
          address_neighborhood: string | null
          address_number: string | null
          address_reference: string | null
          address_state: string | null
          address_street: string | null
          cnpj: string | null
          created_at: string | null
          fiscalflow_empresa_id: string | null
          id: string
          initial_password: string | null
          license_block_message: string | null
          license_block_reason: string | null
          license_block_scheduled_by: string | null
          license_block_scheduled_for: string | null
          license_blocked_at: string | null
          license_blocked_by: string | null
          license_canceled_at: string | null
          license_canceled_by: string | null
          license_status: string
          login_email: string | null
          logo_url: string | null
          name: string
          next_invoice_due_day: number | null
          phone: string | null
          razao_social: string | null
          reseller_id: string | null
          responsible_cpf: string | null
          responsible_email: string | null
          responsible_name: string | null
          responsible_phone: string | null
          responsible_rg: string | null
          serial: string
          slug: string
          subdomain: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          address?: string | null
          address_cep?: string | null
          address_city?: string | null
          address_complement?: string | null
          address_neighborhood?: string | null
          address_number?: string | null
          address_reference?: string | null
          address_state?: string | null
          address_street?: string | null
          cnpj?: string | null
          created_at?: string | null
          fiscalflow_empresa_id?: string | null
          id?: string
          initial_password?: string | null
          license_block_message?: string | null
          license_block_reason?: string | null
          license_block_scheduled_by?: string | null
          license_block_scheduled_for?: string | null
          license_blocked_at?: string | null
          license_blocked_by?: string | null
          license_canceled_at?: string | null
          license_canceled_by?: string | null
          license_status?: string
          login_email?: string | null
          logo_url?: string | null
          name: string
          next_invoice_due_day?: number | null
          phone?: string | null
          razao_social?: string | null
          reseller_id?: string | null
          responsible_cpf?: string | null
          responsible_email?: string | null
          responsible_name?: string | null
          responsible_phone?: string | null
          responsible_rg?: string | null
          serial: string
          slug: string
          subdomain?: string | null
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          address?: string | null
          address_cep?: string | null
          address_city?: string | null
          address_complement?: string | null
          address_neighborhood?: string | null
          address_number?: string | null
          address_reference?: string | null
          address_state?: string | null
          address_street?: string | null
          cnpj?: string | null
          created_at?: string | null
          fiscalflow_empresa_id?: string | null
          id?: string
          initial_password?: string | null
          license_block_message?: string | null
          license_block_reason?: string | null
          license_block_scheduled_by?: string | null
          license_block_scheduled_for?: string | null
          license_blocked_at?: string | null
          license_blocked_by?: string | null
          license_canceled_at?: string | null
          license_canceled_by?: string | null
          license_status?: string
          login_email?: string | null
          logo_url?: string | null
          name?: string
          next_invoice_due_day?: number | null
          phone?: string | null
          razao_social?: string | null
          reseller_id?: string | null
          responsible_cpf?: string | null
          responsible_email?: string | null
          responsible_name?: string | null
          responsible_phone?: string | null
          responsible_rg?: string | null
          serial?: string
          slug?: string
          subdomain?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "companies_reseller_id_fkey"
            columns: ["reseller_id"]
            isOneToOne: false
            referencedRelation: "resellers"
            referencedColumns: ["id"]
          },
        ]
      }
      company_delivery_shifts: {
        Row: {
          company_id: string
          created_at: string
          day_of_week: number
          end_time: string
          id: string
          label: string
          sort_order: number
          start_time: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          day_of_week: number
          end_time: string
          id?: string
          label: string
          sort_order?: number
          start_time: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          day_of_week?: number
          end_time?: string
          id?: string
          label?: string
          sort_order?: number
          start_time?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_delivery_shifts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      company_modules: {
        Row: {
          company_id: string
          created_at: string | null
          enabled: boolean | null
          id: string
          module_name: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string | null
          enabled?: boolean | null
          id?: string
          module_name: string
          updated_at?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string | null
          enabled?: boolean | null
          id?: string
          module_name?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "company_modules_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      company_plans: {
        Row: {
          activated_at: string | null
          activated_by: string | null
          active: boolean
          company_id: string
          created_at: string | null
          expires_at: string | null
          id: string
          plan_name: string
          starts_at: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          activated_by?: string | null
          active?: boolean
          company_id: string
          created_at?: string | null
          expires_at?: string | null
          id?: string
          plan_name?: string
          starts_at?: string
          updated_at?: string | null
        }
        Update: {
          activated_at?: string | null
          activated_by?: string | null
          active?: boolean
          company_id?: string
          created_at?: string | null
          expires_at?: string | null
          id?: string
          plan_name?: string
          starts_at?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "company_plans_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      company_users: {
        Row: {
          company_id: string
          created_at: string | null
          id: string
          is_owner: boolean | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string | null
          id?: string
          is_owner?: boolean | null
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string | null
          id?: string
          is_owner?: boolean | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_users_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      coupons: {
        Row: {
          active: boolean
          auto_apply: boolean
          code: string
          company_id: string
          created_at: string
          discount_type: string
          discount_value: number
          id: string
          is_secret: boolean
          max_discount: number | null
          min_order_value: number | null
          updated_at: string
          usage_count: number
          usage_limit: number | null
          valid_from: string | null
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          auto_apply?: boolean
          code: string
          company_id: string
          created_at?: string
          discount_type: string
          discount_value: number
          id?: string
          is_secret?: boolean
          max_discount?: number | null
          min_order_value?: number | null
          updated_at?: string
          usage_count?: number
          usage_limit?: number | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          active?: boolean
          auto_apply?: boolean
          code?: string
          company_id?: string
          created_at?: string
          discount_type?: string
          discount_value?: number
          id?: string
          is_secret?: boolean
          max_discount?: number | null
          min_order_value?: number | null
          updated_at?: string
          usage_count?: number
          usage_limit?: number | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: []
      }
      customer_addresses: {
        Row: {
          address: string | null
          city: string | null
          company_id: string
          complement: string | null
          created_at: string
          customer_id: string
          id: string
          is_default: boolean
          label: string | null
          neighborhood: string | null
          number: string | null
          reference: string | null
          state: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          city?: string | null
          company_id: string
          complement?: string | null
          created_at?: string
          customer_id: string
          id?: string
          is_default?: boolean
          label?: string | null
          neighborhood?: string | null
          number?: string | null
          reference?: string | null
          state?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          city?: string | null
          company_id?: string
          complement?: string | null
          created_at?: string
          customer_id?: string
          id?: string
          is_default?: boolean
          label?: string | null
          neighborhood?: string | null
          number?: string | null
          reference?: string | null
          state?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_addresses_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          address: string | null
          birth_date: string | null
          cep: string | null
          city: string | null
          company_id: string | null
          complement: string | null
          cpf: string | null
          created_at: string
          email: string | null
          ibge_code: string | null
          id: string
          ie: string | null
          ind_ie_dest: string
          name: string
          neighborhood: string | null
          number: string | null
          person_type: string
          phone: string
          state: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          birth_date?: string | null
          cep?: string | null
          city?: string | null
          company_id?: string | null
          complement?: string | null
          cpf?: string | null
          created_at?: string
          email?: string | null
          ibge_code?: string | null
          id?: string
          ie?: string | null
          ind_ie_dest?: string
          name: string
          neighborhood?: string | null
          number?: string | null
          person_type?: string
          phone: string
          state?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          birth_date?: string | null
          cep?: string | null
          city?: string | null
          company_id?: string | null
          complement?: string | null
          cpf?: string | null
          created_at?: string
          email?: string | null
          ibge_code?: string | null
          id?: string
          ie?: string | null
          ind_ie_dest?: string
          name?: string
          neighborhood?: string | null
          number?: string | null
          person_type?: string
          phone?: string
          state?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customers_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_neighborhoods: {
        Row: {
          active: boolean
          company_id: string
          created_at: string
          delivery_fee: number
          id: string
          neighborhood_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          company_id: string
          created_at?: string
          delivery_fee?: number
          id?: string
          neighborhood_name: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          company_id?: string
          created_at?: string
          delivery_fee?: number
          id?: string
          neighborhood_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_neighborhoods_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      dfe_documentos: {
        Row: {
          chave_acesso: string
          cnpj_emitente: string | null
          company_id: string
          created_at: string
          data_emissao: string | null
          data_manifestacao: string | null
          fiscalflow_id: string | null
          id: string
          ignored: boolean
          imported_at: string | null
          imported_invoice_id: string | null
          nome_emitente: string | null
          nsu: number | null
          numero_nfe: string | null
          raw: Json | null
          serie: string | null
          situacao_nfe: string | null
          status_manifestacao: string
          tipo: string
          tp_nf: number | null
          updated_at: string
          valor_total: number | null
          xml_path: string | null
        }
        ComputedFields: never
        Insert: {
          chave_acesso: string
          cnpj_emitente?: string | null
          company_id: string
          created_at?: string
          data_emissao?: string | null
          data_manifestacao?: string | null
          fiscalflow_id?: string | null
          id?: string
          ignored?: boolean
          imported_at?: string | null
          imported_invoice_id?: string | null
          nome_emitente?: string | null
          nsu?: number | null
          numero_nfe?: string | null
          raw?: Json | null
          serie?: string | null
          situacao_nfe?: string | null
          status_manifestacao?: string
          tipo?: string
          tp_nf?: number | null
          updated_at?: string
          valor_total?: number | null
          xml_path?: string | null
        }
        Update: {
          chave_acesso?: string
          cnpj_emitente?: string | null
          company_id?: string
          created_at?: string
          data_emissao?: string | null
          data_manifestacao?: string | null
          fiscalflow_id?: string | null
          id?: string
          ignored?: boolean
          imported_at?: string | null
          imported_invoice_id?: string | null
          nome_emitente?: string | null
          nsu?: number | null
          numero_nfe?: string | null
          raw?: Json | null
          serie?: string | null
          situacao_nfe?: string | null
          status_manifestacao?: string
          tipo?: string
          tp_nf?: number | null
          updated_at?: string
          valor_total?: number | null
          xml_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dfe_documentos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      dfe_eventos: {
        Row: {
          company_id: string
          created_at: string
          cstat: string | null
          documento_id: string
          id: string
          justificativa: string | null
          nprot: string | null
          payload: Json | null
          tipo: string
          xmotivo: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          cstat?: string | null
          documento_id: string
          id?: string
          justificativa?: string | null
          nprot?: string | null
          payload?: Json | null
          tipo: string
          xmotivo?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          cstat?: string | null
          documento_id?: string
          id?: string
          justificativa?: string | null
          nprot?: string | null
          payload?: Json | null
          tipo?: string
          xmotivo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dfe_eventos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dfe_eventos_documento_id_fkey"
            columns: ["documento_id"]
            isOneToOne: false
            referencedRelation: "dfe_documentos"
            referencedColumns: ["id"]
          },
        ]
      }
      finance_document_counters: {
        Row: {
          company_id: string
          next_value: number
          prefix: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          next_value?: number
          prefix: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          next_value?: number
          prefix?: string
          updated_at?: string
        }
        Relationships: []
      }
      florist_notifications: {
        Row: {
          accepted_at: string | null
          attempts: number
          company_id: string
          created_at: string
          detail: string | null
          event: string
          id: string
          lease_token: string | null
          lease_until: string | null
          order_id: string
          stage_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          attempts?: number
          company_id: string
          created_at?: string
          detail?: string | null
          event: string
          id?: string
          lease_token?: string | null
          lease_until?: string | null
          order_id: string
          stage_id?: string
          status?: string
        }
        Update: {
          accepted_at?: string | null
          attempts?: number
          company_id?: string
          created_at?: string
          detail?: string | null
          event?: string
          id?: string
          lease_token?: string | null
          lease_until?: string | null
          order_id?: string
          stage_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "florist_notifications_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "florist_notifications_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_count_items: {
        Row: {
          approved: boolean
          company_id: string
          count_id: string
          counted_at: string | null
          counted_by: string | null
          counted_qty: number | null
          created_at: string
          expected_qty: number
          final_qty: number | null
          id: string
          product_id: string
          recount_qty: number | null
          unit_cost: number
          updated_at: string
          variance: number | null
        }
        ComputedFields: never
        Insert: {
          approved?: boolean
          company_id: string
          count_id: string
          counted_at?: string | null
          counted_by?: string | null
          counted_qty?: number | null
          created_at?: string
          expected_qty?: number
          final_qty?: number | null
          id?: string
          product_id: string
          recount_qty?: number | null
          unit_cost?: number
          updated_at?: string
          variance?: number | null
        }
        Update: {
          approved?: boolean
          company_id?: string
          count_id?: string
          counted_at?: string | null
          counted_by?: string | null
          counted_qty?: number | null
          created_at?: string
          expected_qty?: number
          final_qty?: number | null
          id?: string
          product_id?: string
          recount_qty?: number | null
          unit_cost?: number
          updated_at?: string
          variance?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "inventory_count_items_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_count_items_count_id_fkey"
            columns: ["count_id"]
            isOneToOne: false
            referencedRelation: "inventory_counts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_count_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_counts: {
        Row: {
          adjustment_value: number
          closed_at: string | null
          closed_by: string | null
          company_id: string
          created_at: string
          divergent_items: number
          id: string
          notes: string | null
          opened_by: string | null
          reference_date: string
          scope: string
          scope_ref: Json | null
          status: string
          total_items: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          adjustment_value?: number
          closed_at?: string | null
          closed_by?: string | null
          company_id: string
          created_at?: string
          divergent_items?: number
          id?: string
          notes?: string | null
          opened_by?: string | null
          reference_date?: string
          scope?: string
          scope_ref?: Json | null
          status?: string
          total_items?: number
          updated_at?: string
        }
        Update: {
          adjustment_value?: number
          closed_at?: string | null
          closed_by?: string | null
          company_id?: string
          created_at?: string
          divergent_items?: number
          id?: string
          notes?: string | null
          opened_by?: string | null
          reference_date?: string
          scope?: string
          scope_ref?: Json | null
          status?: string
          total_items?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_counts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      media_kit_files: {
        Row: {
          category: string
          created_at: string
          description: string | null
          file_name: string
          file_path: string
          file_type: string | null
          id: string
          size_bytes: number | null
          title: string
          updated_at: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          file_name: string
          file_path: string
          file_type?: string | null
          id?: string
          size_bytes?: number | null
          title: string
          updated_at?: string
          uploaded_by?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          file_name?: string
          file_path?: string
          file_type?: string | null
          id?: string
          size_bytes?: number | null
          title?: string
          updated_at?: string
          uploaded_by?: string | null
        }
        Relationships: []
      }
      nfce_inutilizacoes: {
        Row: {
          ambiente: string | null
          ano: number
          company_id: string
          created_at: string
          created_by: string
          external_id: string | null
          id: string
          justificativa: string
          motivo_rejeicao: string | null
          numero_final: number
          numero_inicial: number
          protocolo: string | null
          request_payload: Json | null
          response_payload: Json | null
          serie: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ambiente?: string | null
          ano: number
          company_id: string
          created_at?: string
          created_by: string
          external_id?: string | null
          id?: string
          justificativa: string
          motivo_rejeicao?: string | null
          numero_final: number
          numero_inicial: number
          protocolo?: string | null
          request_payload?: Json | null
          response_payload?: Json | null
          serie: string
          status?: string
          updated_at?: string
        }
        Update: {
          ambiente?: string | null
          ano?: number
          company_id?: string
          created_at?: string
          created_by?: string
          external_id?: string | null
          id?: string
          justificativa?: string
          motivo_rejeicao?: string | null
          numero_final?: number
          numero_inicial?: number
          protocolo?: string | null
          request_payload?: Json | null
          response_payload?: Json | null
          serie?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "nfce_inutilizacoes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      nfce_records: {
        Row: {
          ambiente: string | null
          chave_acesso: string | null
          company_id: string
          contingencia_efetivada: boolean
          contingencia_offline: boolean
          created_at: string
          external_id: string
          id: string
          motivo_rejeicao: string | null
          nfce_id: string | null
          numero: string | null
          protocolo: string | null
          qrcode_url: string | null
          request_payload: Json | null
          response_payload: Json | null
          sale_id: string | null
          serie: string | null
          status: string
          updated_at: string
          valor_total: number
          webhook_payload: Json | null
          xml_content: string | null
          xml_url: string | null
        }
        ComputedFields: never
        Insert: {
          ambiente?: string | null
          chave_acesso?: string | null
          company_id: string
          contingencia_efetivada?: boolean
          contingencia_offline?: boolean
          created_at?: string
          external_id: string
          id?: string
          motivo_rejeicao?: string | null
          nfce_id?: string | null
          numero?: string | null
          protocolo?: string | null
          qrcode_url?: string | null
          request_payload?: Json | null
          response_payload?: Json | null
          sale_id?: string | null
          serie?: string | null
          status?: string
          updated_at?: string
          valor_total?: number
          webhook_payload?: Json | null
          xml_content?: string | null
          xml_url?: string | null
        }
        Update: {
          ambiente?: string | null
          chave_acesso?: string | null
          company_id?: string
          contingencia_efetivada?: boolean
          contingencia_offline?: boolean
          created_at?: string
          external_id?: string
          id?: string
          motivo_rejeicao?: string | null
          nfce_id?: string | null
          numero?: string | null
          protocolo?: string | null
          qrcode_url?: string | null
          request_payload?: Json | null
          response_payload?: Json | null
          sale_id?: string | null
          serie?: string | null
          status?: string
          updated_at?: string
          valor_total?: number
          webhook_payload?: Json | null
          xml_content?: string | null
          xml_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nfce_records_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nfce_records_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "pdv_sales"
            referencedColumns: ["id"]
          },
        ]
      }
      nfe_inutilizacoes: {
        Row: {
          ambiente: string | null
          ano: number
          company_id: string
          created_at: string
          created_by: string
          external_id: string | null
          id: string
          justificativa: string
          motivo_rejeicao: string | null
          numero_final: number
          numero_inicial: number
          protocolo: string | null
          request_payload: Json | null
          response_payload: Json | null
          serie: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ambiente?: string | null
          ano: number
          company_id: string
          created_at?: string
          created_by: string
          external_id?: string | null
          id?: string
          justificativa: string
          motivo_rejeicao?: string | null
          numero_final: number
          numero_inicial: number
          protocolo?: string | null
          request_payload?: Json | null
          response_payload?: Json | null
          serie: string
          status?: string
          updated_at?: string
        }
        Update: {
          ambiente?: string | null
          ano?: number
          company_id?: string
          created_at?: string
          created_by?: string
          external_id?: string | null
          id?: string
          justificativa?: string
          motivo_rejeicao?: string | null
          numero_final?: number
          numero_inicial?: number
          protocolo?: string | null
          request_payload?: Json | null
          response_payload?: Json | null
          serie?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      nfe_records: {
        Row: {
          ambiente: string | null
          chave_acesso: string | null
          company_id: string
          created_at: string
          created_by: string | null
          danfe_url: string | null
          destinatario: Json | null
          external_id: string
          finalidade: number | null
          id: string
          motivo_rejeicao: string | null
          natureza_operacao: string | null
          nfe_id: string | null
          numero: string | null
          protocolo: string | null
          request_payload: Json | null
          response_payload: Json | null
          serie: string | null
          status: string
          updated_at: string
          valor_total: number
          webhook_payload: Json | null
          xml_url: string | null
        }
        ComputedFields: never
        Insert: {
          ambiente?: string | null
          chave_acesso?: string | null
          company_id: string
          created_at?: string
          created_by?: string | null
          danfe_url?: string | null
          destinatario?: Json | null
          external_id: string
          finalidade?: number | null
          id?: string
          motivo_rejeicao?: string | null
          natureza_operacao?: string | null
          nfe_id?: string | null
          numero?: string | null
          protocolo?: string | null
          request_payload?: Json | null
          response_payload?: Json | null
          serie?: string | null
          status?: string
          updated_at?: string
          valor_total?: number
          webhook_payload?: Json | null
          xml_url?: string | null
        }
        Update: {
          ambiente?: string | null
          chave_acesso?: string | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          danfe_url?: string | null
          destinatario?: Json | null
          external_id?: string
          finalidade?: number | null
          id?: string
          motivo_rejeicao?: string | null
          natureza_operacao?: string | null
          nfe_id?: string | null
          numero?: string | null
          protocolo?: string | null
          request_payload?: Json | null
          response_payload?: Json | null
          serie?: string | null
          status?: string
          updated_at?: string
          valor_total?: number
          webhook_payload?: Json | null
          xml_url?: string | null
        }
        Relationships: []
      }
      optional_group_categories: {
        Row: {
          category_id: string
          group_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          group_id: string
          id?: string
        }
        Update: {
          category_id?: string
          group_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "optional_group_categories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "optional_group_categories_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "optional_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      optional_group_items: {
        Row: {
          active: boolean
          company_id: string
          created_at: string
          description: string | null
          display_order: number | null
          group_id: string
          id: string
          image_url: string | null
          name: string
          price: number
          section: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          company_id: string
          created_at?: string
          description?: string | null
          display_order?: number | null
          group_id: string
          id?: string
          image_url?: string | null
          name: string
          price?: number
          section?: string | null
        }
        Update: {
          active?: boolean
          company_id?: string
          created_at?: string
          description?: string | null
          display_order?: number | null
          group_id?: string
          id?: string
          image_url?: string | null
          name?: string
          price?: number
          section?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "optional_group_items_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "optional_group_items_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "optional_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      optional_group_products: {
        Row: {
          group_id: string
          id: string
          max_select_override: number | null
          min_select_override: number | null
          product_id: string
        }
        ComputedFields: never
        Insert: {
          group_id: string
          id?: string
          max_select_override?: number | null
          min_select_override?: number | null
          product_id: string
        }
        Update: {
          group_id?: string
          id?: string
          max_select_override?: number | null
          min_select_override?: number | null
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "optional_group_products_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "optional_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "optional_group_products_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      optional_groups: {
        Row: {
          active: boolean
          company_id: string
          created_at: string
          display_order: number | null
          id: string
          layout: string
          max_quantity_per_item: number
          max_select: number
          min_select: number
          name: string
          section_order: string[]
          updated_at: string
          waiter_only: boolean
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          company_id: string
          created_at?: string
          display_order?: number | null
          id?: string
          layout?: string
          max_quantity_per_item?: number
          max_select?: number
          min_select?: number
          name: string
          section_order?: string[]
          updated_at?: string
          waiter_only?: boolean
        }
        Update: {
          active?: boolean
          company_id?: string
          created_at?: string
          display_order?: number | null
          id?: string
          layout?: string
          max_quantity_per_item?: number
          max_select?: number
          min_select?: number
          name?: string
          section_order?: string[]
          updated_at?: string
          waiter_only?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "optional_groups_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      order_gift_details: {
        Row: {
          allow_notify_recipient: boolean
          card_included: boolean
          card_message: string | null
          company_id: string
          created_at: string
          id: string
          is_gift: boolean
          occasion: string | null
          order_id: string
          recipient_name: string | null
          recipient_phone: string | null
          scheduled_date: string | null
          scheduled_slot: string | null
          special_instructions: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allow_notify_recipient?: boolean
          card_included?: boolean
          card_message?: string | null
          company_id: string
          created_at?: string
          id?: string
          is_gift?: boolean
          occasion?: string | null
          order_id: string
          recipient_name?: string | null
          recipient_phone?: string | null
          scheduled_date?: string | null
          scheduled_slot?: string | null
          special_instructions?: string | null
          updated_at?: string
        }
        Update: {
          allow_notify_recipient?: boolean
          card_included?: boolean
          card_message?: string | null
          company_id?: string
          created_at?: string
          id?: string
          is_gift?: boolean
          occasion?: string | null
          order_id?: string
          recipient_name?: string | null
          recipient_phone?: string | null
          scheduled_date?: string | null
          scheduled_slot?: string | null
          special_instructions?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_gift_details_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_gift_details_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          added_after: boolean
          company_id: string | null
          created_at: string
          id: string
          name: string
          notes: string | null
          order_id: string
          price: number
          product_id: string | null
          quantity: number
          swapped_from: string | null
        }
        ComputedFields: never
        Insert: {
          added_after?: boolean
          company_id?: string | null
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          order_id: string
          price: number
          product_id?: string | null
          quantity?: number
          swapped_from?: string | null
        }
        Update: {
          added_after?: boolean
          company_id?: string | null
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          order_id?: string
          price?: number
          product_id?: string | null
          quantity?: number
          swapped_from?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      order_short_code_counters: {
        Row: {
          company_id: string
          counter_date: string | null
          next_value: number
          prefix: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          counter_date?: string | null
          next_value?: number
          prefix: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          counter_date?: string | null
          next_value?: number
          prefix?: string
          updated_at?: string
        }
        Relationships: []
      }
      orders: {
        Row: {
          company_id: string | null
          confirmed_at: string | null
          coupon_code: string | null
          created_at: string
          customer_name: string
          customer_phone: string | null
          daily_number: number | null
          delivery_address: string | null
          discount_amount: number
          florist_fulfillments: NonNullable<Json>
          florist_items_snapshot: Json | null
          followup_sent: boolean
          id: string
          notes: string | null
          order_code: string
          origin: string
          paid_amount: number
          paid_items: Json | null
          payment_status: string
          pdv_sale_id: string | null
          printed: boolean | null
          printed_at: string | null
          short_code: string | null
          split_info: Json | null
          status: Database["public"]["Enums"]["order_status"]
          total: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          confirmed_at?: string | null
          coupon_code?: string | null
          created_at?: string
          customer_name: string
          customer_phone?: string | null
          daily_number?: number | null
          delivery_address?: string | null
          discount_amount?: number
          florist_fulfillments?: NonNullable<Json>
          florist_items_snapshot?: Json | null
          followup_sent?: boolean
          id?: string
          notes?: string | null
          order_code?: string
          origin?: string
          paid_amount?: number
          paid_items?: Json | null
          payment_status?: string
          pdv_sale_id?: string | null
          printed?: boolean | null
          printed_at?: string | null
          short_code?: string | null
          split_info?: Json | null
          status?: Database["public"]["Enums"]["order_status"]
          total?: number
          updated_at?: string
        }
        Update: {
          company_id?: string | null
          confirmed_at?: string | null
          coupon_code?: string | null
          created_at?: string
          customer_name?: string
          customer_phone?: string | null
          daily_number?: number | null
          delivery_address?: string | null
          discount_amount?: number
          florist_fulfillments?: NonNullable<Json>
          florist_items_snapshot?: Json | null
          followup_sent?: boolean
          id?: string
          notes?: string | null
          order_code?: string
          origin?: string
          paid_amount?: number
          paid_items?: Json | null
          payment_status?: string
          pdv_sale_id?: string | null
          printed?: boolean | null
          printed_at?: string | null
          short_code?: string | null
          split_info?: Json | null
          status?: Database["public"]["Enums"]["order_status"]
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_pdv_sale_id_fkey"
            columns: ["pdv_sale_id"]
            isOneToOne: false
            referencedRelation: "pdv_sales"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_methods: {
        Row: {
          active: boolean | null
          channel: string
          company_id: string
          created_at: string | null
          description: string | null
          display_order: number | null
          id: string
          installment_interval: number
          installment_period: string
          installment_start_rule: string
          installments_count: number
          integration_type: string | null
          issue_nfce: boolean
          name: string
          nfe_ref_code: string | null
          payment_type: string
          pix_key: string | null
          show_for_delivery: boolean
          show_for_pickup: boolean
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          channel?: string
          company_id: string
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          installment_interval?: number
          installment_period?: string
          installment_start_rule?: string
          installments_count?: number
          integration_type?: string | null
          issue_nfce?: boolean
          name: string
          nfe_ref_code?: string | null
          payment_type?: string
          pix_key?: string | null
          show_for_delivery?: boolean
          show_for_pickup?: boolean
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          channel?: string
          company_id?: string
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          installment_interval?: number
          installment_period?: string
          installment_start_rule?: string
          installments_count?: number
          integration_type?: string | null
          issue_nfce?: boolean
          name?: string
          nfe_ref_code?: string | null
          payment_type?: string
          pix_key?: string | null
          show_for_delivery?: boolean
          show_for_pickup?: boolean
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_methods_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      pdv_sale_cancellations: {
        Row: {
          cancelled_at: string
          cancelled_by: string | null
          cancelled_by_name: string | null
          company_id: string
          created_at: string
          id: string
          reason: string
          register_id: string | null
          sale_id: string
          tef_reversed: boolean
        }
        ComputedFields: never
        Insert: {
          cancelled_at?: string
          cancelled_by?: string | null
          cancelled_by_name?: string | null
          company_id: string
          created_at?: string
          id?: string
          reason: string
          register_id?: string | null
          sale_id: string
          tef_reversed?: boolean
        }
        Update: {
          cancelled_at?: string
          cancelled_by?: string | null
          cancelled_by_name?: string | null
          company_id?: string
          created_at?: string
          id?: string
          reason?: string
          register_id?: string | null
          sale_id?: string
          tef_reversed?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "pdv_sale_cancellations_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pdv_sale_cancellations_register_id_fkey"
            columns: ["register_id"]
            isOneToOne: false
            referencedRelation: "cash_registers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pdv_sale_cancellations_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "pdv_sales"
            referencedColumns: ["id"]
          },
        ]
      }
      pdv_sale_items: {
        Row: {
          created_at: string | null
          id: string
          product_id: string | null
          product_name: string
          quantity: number
          sale_id: string
          total_price: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          product_id?: string | null
          product_name: string
          quantity?: number
          sale_id: string
          total_price: number
          unit_price: number
        }
        Update: {
          created_at?: string | null
          id?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          sale_id?: string
          total_price?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "pdv_sale_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pdv_sale_items_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "pdv_sales"
            referencedColumns: ["id"]
          },
        ]
      }
      pdv_sale_number_counters: {
        Row: {
          company_id: string
          next_value: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          next_value?: number
          updated_at?: string
        }
        Update: {
          company_id?: string
          next_value?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pdv_sale_number_counters_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      pdv_sale_payments: {
        Row: {
          amount: number
          company_id: string
          created_at: string
          id: string
          integration: string | null
          payment_method_id: string | null
          payment_method_name: string
          sale_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          company_id: string
          created_at?: string
          id?: string
          integration?: string | null
          payment_method_id?: string | null
          payment_method_name: string
          sale_id: string
        }
        Update: {
          amount?: number
          company_id?: string
          created_at?: string
          id?: string
          integration?: string | null
          payment_method_id?: string | null
          payment_method_name?: string
          sale_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pdv_sale_payments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pdv_sale_payments_payment_method_id_fkey"
            columns: ["payment_method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pdv_sale_payments_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "pdv_sales"
            referencedColumns: ["id"]
          },
        ]
      }
      pdv_sales: {
        Row: {
          cash_register_id: string
          company_id: string
          created_at: string | null
          created_by: string
          customer_name: string | null
          discount: number | null
          final_total: number
          fiscal_mode: string
          id: string
          imported_order_id: string | null
          notes: string | null
          order_id: string | null
          payment_method_id: string | null
          pv_numero: number | null
          source_module: string
          total: number
        }
        ComputedFields: never
        Insert: {
          cash_register_id: string
          company_id: string
          created_at?: string | null
          created_by: string
          customer_name?: string | null
          discount?: number | null
          final_total?: number
          fiscal_mode?: string
          id?: string
          imported_order_id?: string | null
          notes?: string | null
          order_id?: string | null
          payment_method_id?: string | null
          pv_numero?: number | null
          source_module?: string
          total?: number
        }
        Update: {
          cash_register_id?: string
          company_id?: string
          created_at?: string | null
          created_by?: string
          customer_name?: string | null
          discount?: number | null
          final_total?: number
          fiscal_mode?: string
          id?: string
          imported_order_id?: string | null
          notes?: string | null
          order_id?: string | null
          payment_method_id?: string | null
          pv_numero?: number | null
          source_module?: string
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "pdv_sales_cash_register_id_fkey"
            columns: ["cash_register_id"]
            isOneToOne: false
            referencedRelation: "cash_registers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pdv_sales_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pdv_sales_imported_order_id_fkey"
            columns: ["imported_order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pdv_sales_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pdv_sales_payment_method_id_fkey"
            columns: ["payment_method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
        ]
      }
      pdv_settings: {
        Row: {
          allow_price_change_on_sale: boolean
          auto_generate_gtin: boolean
          auto_open_drawer_cash: boolean
          auto_print_closing_report: boolean
          auto_print_on_finish: boolean
          auto_print_second_copy: boolean
          blind_close_enabled: boolean
          block_close_with_pending_sales: boolean
          block_sale_without_price: boolean
          cash_control_enabled: boolean
          clear_screen_after_sale: boolean
          company_id: string
          confirm_quantity_above: number
          created_at: string
          crediario_receipt_copies: number
          credit_receipt_tax_rule_id: string | null
          credit_sale_enabled: boolean
          credit_sale_fiscal_mode: string
          default_fiscal_mode: string
          id: string
          nfe_ambiente: string | null
          nfe_finalidade: number | null
          nfe_natureza_operacao: string | null
          nfe_print_danfe: boolean | null
          nfe_print_format: string | null
          nfe_proximo_numero: number | null
          nfe_serie: string | null
          print_on_finish_mode: string
          print_show_customer: boolean
          print_show_discount: boolean
          print_show_logo: boolean
          print_show_product_notes: boolean
          print_show_review_qr: boolean
          print_show_sale_notes: boolean
          print_show_serial: boolean
          print_show_surcharge: boolean
          promo_message: string
          require_customer_above_value: number
          require_movement_reason: boolean
          review_qr_url: string
          stock_move_on_fiscal_only: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allow_price_change_on_sale?: boolean
          auto_generate_gtin?: boolean
          auto_open_drawer_cash?: boolean
          auto_print_closing_report?: boolean
          auto_print_on_finish?: boolean
          auto_print_second_copy?: boolean
          blind_close_enabled?: boolean
          block_close_with_pending_sales?: boolean
          block_sale_without_price?: boolean
          cash_control_enabled?: boolean
          clear_screen_after_sale?: boolean
          company_id: string
          confirm_quantity_above?: number
          created_at?: string
          crediario_receipt_copies?: number
          credit_receipt_tax_rule_id?: string | null
          credit_sale_enabled?: boolean
          credit_sale_fiscal_mode?: string
          default_fiscal_mode?: string
          id?: string
          nfe_ambiente?: string | null
          nfe_finalidade?: number | null
          nfe_natureza_operacao?: string | null
          nfe_print_danfe?: boolean | null
          nfe_print_format?: string | null
          nfe_proximo_numero?: number | null
          nfe_serie?: string | null
          print_on_finish_mode?: string
          print_show_customer?: boolean
          print_show_discount?: boolean
          print_show_logo?: boolean
          print_show_product_notes?: boolean
          print_show_review_qr?: boolean
          print_show_sale_notes?: boolean
          print_show_serial?: boolean
          print_show_surcharge?: boolean
          promo_message?: string
          require_customer_above_value?: number
          require_movement_reason?: boolean
          review_qr_url?: string
          stock_move_on_fiscal_only?: boolean
          updated_at?: string
        }
        Update: {
          allow_price_change_on_sale?: boolean
          auto_generate_gtin?: boolean
          auto_open_drawer_cash?: boolean
          auto_print_closing_report?: boolean
          auto_print_on_finish?: boolean
          auto_print_second_copy?: boolean
          blind_close_enabled?: boolean
          block_close_with_pending_sales?: boolean
          block_sale_without_price?: boolean
          cash_control_enabled?: boolean
          clear_screen_after_sale?: boolean
          company_id?: string
          confirm_quantity_above?: number
          created_at?: string
          crediario_receipt_copies?: number
          credit_receipt_tax_rule_id?: string | null
          credit_sale_enabled?: boolean
          credit_sale_fiscal_mode?: string
          default_fiscal_mode?: string
          id?: string
          nfe_ambiente?: string | null
          nfe_finalidade?: number | null
          nfe_natureza_operacao?: string | null
          nfe_print_danfe?: boolean | null
          nfe_print_format?: string | null
          nfe_proximo_numero?: number | null
          nfe_serie?: string | null
          print_on_finish_mode?: string
          print_show_customer?: boolean
          print_show_discount?: boolean
          print_show_logo?: boolean
          print_show_product_notes?: boolean
          print_show_review_qr?: boolean
          print_show_sale_notes?: boolean
          print_show_serial?: boolean
          print_show_surcharge?: boolean
          promo_message?: string
          require_customer_above_value?: number
          require_movement_reason?: boolean
          review_qr_url?: string
          stock_move_on_fiscal_only?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pdv_settings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pdv_settings_credit_receipt_tax_rule_id_fkey"
            columns: ["credit_receipt_tax_rule_id"]
            isOneToOne: false
            referencedRelation: "tax_rules"
            referencedColumns: ["id"]
          },
        ]
      }
      pdv_v2_open_charges: {
        Row: {
          cash_register_id: string
          company_id: string
          completed_at: string | null
          context: string
          context_ref: NonNullable<Json>
          created_at: string
          created_by: string | null
          id: string
          paid_amount: number
          paid_lines: NonNullable<Json>
          status: string
          total: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cash_register_id: string
          company_id: string
          completed_at?: string | null
          context: string
          context_ref: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          paid_amount?: number
          paid_lines?: NonNullable<Json>
          status?: string
          total: number
          updated_at?: string
        }
        Update: {
          cash_register_id?: string
          company_id?: string
          completed_at?: string | null
          context?: string
          context_ref?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          paid_amount?: number
          paid_lines?: NonNullable<Json>
          status?: string
          total?: number
          updated_at?: string
        }
        Relationships: []
      }
      pinpdv_logs: {
        Row: {
          action: string
          company_id: string | null
          created_at: string
          duration_ms: number | null
          error_message: string | null
          http_status: number | null
          id: string
          identifier: string | null
          request_payload: Json | null
          response_payload: Json | null
        }
        ComputedFields: never
        Insert: {
          action: string
          company_id?: string | null
          created_at?: string
          duration_ms?: number | null
          error_message?: string | null
          http_status?: number | null
          id?: string
          identifier?: string | null
          request_payload?: Json | null
          response_payload?: Json | null
        }
        Update: {
          action?: string
          company_id?: string | null
          created_at?: string
          duration_ms?: number | null
          error_message?: string | null
          http_status?: number | null
          id?: string
          identifier?: string | null
          request_payload?: Json | null
          response_payload?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "pinpdv_logs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      pinpdv_terminal_locks: {
        Row: {
          cash_register_id: string | null
          company_id: string
          expires_at: string
          external_id: string | null
          locked_at: string
          terminal_id: string
        }
        ComputedFields: never
        Insert: {
          cash_register_id?: string | null
          company_id: string
          expires_at?: string
          external_id?: string | null
          locked_at?: string
          terminal_id: string
        }
        Update: {
          cash_register_id?: string | null
          company_id?: string
          expires_at?: string
          external_id?: string | null
          locked_at?: string
          terminal_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pinpdv_terminal_locks_cash_register_id_fkey"
            columns: ["cash_register_id"]
            isOneToOne: false
            referencedRelation: "cash_registers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pinpdv_terminal_locks_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pinpdv_terminal_locks_terminal_id_fkey"
            columns: ["terminal_id"]
            isOneToOne: true
            referencedRelation: "pinpdv_terminals"
            referencedColumns: ["id"]
          },
        ]
      }
      pinpdv_terminals: {
        Row: {
          active: boolean
          apelido: string | null
          company_id: string
          created_at: string
          default_cash_register_id: string | null
          id: string
          serial: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          apelido?: string | null
          company_id: string
          created_at?: string
          default_cash_register_id?: string | null
          id?: string
          serial: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          apelido?: string | null
          company_id?: string
          created_at?: string
          default_cash_register_id?: string | null
          id?: string
          serial?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pinpdv_terminals_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pinpdv_terminals_default_cash_register_id_fkey"
            columns: ["default_cash_register_id"]
            isOneToOne: false
            referencedRelation: "cash_registers"
            referencedColumns: ["id"]
          },
        ]
      }
      print_queue: {
        Row: {
          company_id: string
          created_at: string
          html_content: string
          id: string
          job_type: string | null
          label: string | null
          printed: boolean
          printed_at: string | null
          station_id: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          html_content: string
          id?: string
          job_type?: string | null
          label?: string | null
          printed?: boolean
          printed_at?: string | null
          station_id?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          html_content?: string
          id?: string
          job_type?: string | null
          label?: string | null
          printed?: boolean
          printed_at?: string | null
          station_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "print_queue_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "print_queue_station_id_fkey"
            columns: ["station_id"]
            isOneToOne: false
            referencedRelation: "print_stations"
            referencedColumns: ["id"]
          },
        ]
      }
      print_stations: {
        Row: {
          company_id: string
          created_at: string | null
          id: string
          name: string
          printer_name: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string | null
          id?: string
          name: string
          printer_name?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string | null
          id?: string
          name?: string
          printer_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "print_stations_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      product_cost_history: {
        Row: {
          changed_by: string | null
          company_id: string | null
          created_at: string
          id: string
          new_cost: number | null
          old_cost: number | null
          product_id: string
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          company_id?: string | null
          created_at?: string
          id?: string
          new_cost?: number | null
          old_cost?: number | null
          product_id: string
        }
        Update: {
          changed_by?: string | null
          company_id?: string | null
          created_at?: string
          id?: string
          new_cost?: number | null
          old_cost?: number | null
          product_id?: string
        }
        Relationships: []
      }
      product_optionals: {
        Row: {
          active: boolean
          company_id: string | null
          created_at: string
          id: string
          name: string
          price: number
          product_id: string
          type: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          company_id?: string | null
          created_at?: string
          id?: string
          name: string
          price?: number
          product_id: string
          type: string
        }
        Update: {
          active?: boolean
          company_id?: string | null
          created_at?: string
          id?: string
          name?: string
          price?: number
          product_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_optionals_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_optionals_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          active: boolean
          batch_number: string | null
          brand: string | null
          category: string
          cest: string | null
          cfop: string | null
          code: string | null
          company_id: string | null
          cost_price: number | null
          created_at: string
          description: string | null
          display_order: number | null
          expiration_date: string | null
          fast_hotkey: string | null
          gross_weight: number | null
          gtin: string | null
          icms_origin: string
          id: string
          image_url: string | null
          is_new: boolean
          is_scale_item: boolean
          menu_item: boolean
          min_stock: number
          name: string
          ncm: string | null
          net_weight: number | null
          pdv_item: boolean
          price: number
          price_per_kg: boolean
          product_type: string
          qr_item: boolean
          scale_barcode: string | null
          sell_by_weight: boolean
          shelf_life_days: number | null
          stock_quantity: number
          subcategory_id: string | null
          supplier_id: string | null
          swappable_in_order: boolean
          tax_rule_id: string | null
          track_stock: boolean
          unit: string
          updated_at: string
          waiter_item: boolean
          wholesale_min_qty: number | null
          wholesale_price: number | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          batch_number?: string | null
          brand?: string | null
          category: string
          cest?: string | null
          cfop?: string | null
          code?: string | null
          company_id?: string | null
          cost_price?: number | null
          created_at?: string
          description?: string | null
          display_order?: number | null
          expiration_date?: string | null
          fast_hotkey?: string | null
          gross_weight?: number | null
          gtin?: string | null
          icms_origin?: string
          id?: string
          image_url?: string | null
          is_new?: boolean
          is_scale_item?: boolean
          menu_item?: boolean
          min_stock?: number
          name: string
          ncm?: string | null
          net_weight?: number | null
          pdv_item?: boolean
          price: number
          price_per_kg?: boolean
          product_type?: string
          qr_item?: boolean
          scale_barcode?: string | null
          sell_by_weight?: boolean
          shelf_life_days?: number | null
          stock_quantity?: number
          subcategory_id?: string | null
          supplier_id?: string | null
          swappable_in_order?: boolean
          tax_rule_id?: string | null
          track_stock?: boolean
          unit?: string
          updated_at?: string
          waiter_item?: boolean
          wholesale_min_qty?: number | null
          wholesale_price?: number | null
        }
        Update: {
          active?: boolean
          batch_number?: string | null
          brand?: string | null
          category?: string
          cest?: string | null
          cfop?: string | null
          code?: string | null
          company_id?: string | null
          cost_price?: number | null
          created_at?: string
          description?: string | null
          display_order?: number | null
          expiration_date?: string | null
          fast_hotkey?: string | null
          gross_weight?: number | null
          gtin?: string | null
          icms_origin?: string
          id?: string
          image_url?: string | null
          is_new?: boolean
          is_scale_item?: boolean
          menu_item?: boolean
          min_stock?: number
          name?: string
          ncm?: string | null
          net_weight?: number | null
          pdv_item?: boolean
          price?: number
          price_per_kg?: boolean
          product_type?: string
          qr_item?: boolean
          scale_barcode?: string | null
          sell_by_weight?: boolean
          shelf_life_days?: number | null
          stock_quantity?: number
          subcategory_id?: string | null
          supplier_id?: string | null
          swappable_in_order?: boolean
          tax_rule_id?: string | null
          track_stock?: boolean
          unit?: string
          updated_at?: string
          waiter_item?: boolean
          wholesale_min_qty?: number | null
          wholesale_price?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "products_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_subcategory_id_fkey"
            columns: ["subcategory_id"]
            isOneToOne: false
            referencedRelation: "subcategories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_tax_rule_id_fkey"
            columns: ["tax_rule_id"]
            isOneToOne: false
            referencedRelation: "tax_rules"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          email: string
          full_name: string | null
          id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          email: string
          full_name?: string | null
          id: string
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          email?: string
          full_name?: string | null
          id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      purchase_invoice_items: {
        Row: {
          company_id: string
          conversion_factor: number
          created_at: string
          id: string
          invoice_id: string
          product_id: string | null
          quantidade: number
          sale_price: number | null
          stock_applied: boolean
          stock_unit: string | null
          unit_weight_kg: number | null
          valor_total: number
          valor_unitario: number
          xml_cfop: string | null
          xml_codigo: string | null
          xml_descricao: string | null
          xml_ean: string | null
          xml_ncm: string | null
          xml_unidade: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          conversion_factor?: number
          created_at?: string
          id?: string
          invoice_id: string
          product_id?: string | null
          quantidade?: number
          sale_price?: number | null
          stock_applied?: boolean
          stock_unit?: string | null
          unit_weight_kg?: number | null
          valor_total?: number
          valor_unitario?: number
          xml_cfop?: string | null
          xml_codigo?: string | null
          xml_descricao?: string | null
          xml_ean?: string | null
          xml_ncm?: string | null
          xml_unidade?: string | null
        }
        Update: {
          company_id?: string
          conversion_factor?: number
          created_at?: string
          id?: string
          invoice_id?: string
          product_id?: string | null
          quantidade?: number
          sale_price?: number | null
          stock_applied?: boolean
          stock_unit?: string | null
          unit_weight_kg?: number | null
          valor_total?: number
          valor_unitario?: number
          xml_cfop?: string | null
          xml_codigo?: string | null
          xml_descricao?: string | null
          xml_ean?: string | null
          xml_ncm?: string | null
          xml_unidade?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "purchase_invoice_items_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_invoice_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "purchase_invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_invoice_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_invoices: {
        Row: {
          chave_acesso: string | null
          cnpj_emitente: string | null
          company_id: string
          created_at: string
          created_by: string | null
          data_emissao: string | null
          data_entrada: string | null
          dfe_documento_id: string | null
          id: string
          modelo: string | null
          natureza_operacao: string | null
          nome_emitente: string | null
          notes: string | null
          numero_nfe: string | null
          origem: string
          pagamentos: NonNullable<Json>
          serie: string | null
          status: string
          supplier_id: string | null
          tipo_frete: string | null
          updated_at: string
          valor_total: number | null
          xml_path: string | null
        }
        ComputedFields: never
        Insert: {
          chave_acesso?: string | null
          cnpj_emitente?: string | null
          company_id: string
          created_at?: string
          created_by?: string | null
          data_emissao?: string | null
          data_entrada?: string | null
          dfe_documento_id?: string | null
          id?: string
          modelo?: string | null
          natureza_operacao?: string | null
          nome_emitente?: string | null
          notes?: string | null
          numero_nfe?: string | null
          origem?: string
          pagamentos?: NonNullable<Json>
          serie?: string | null
          status?: string
          supplier_id?: string | null
          tipo_frete?: string | null
          updated_at?: string
          valor_total?: number | null
          xml_path?: string | null
        }
        Update: {
          chave_acesso?: string | null
          cnpj_emitente?: string | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          data_emissao?: string | null
          data_entrada?: string | null
          dfe_documento_id?: string | null
          id?: string
          modelo?: string | null
          natureza_operacao?: string | null
          nome_emitente?: string | null
          notes?: string | null
          numero_nfe?: string | null
          origem?: string
          pagamentos?: NonNullable<Json>
          serie?: string | null
          status?: string
          supplier_id?: string | null
          tipo_frete?: string | null
          updated_at?: string
          valor_total?: number | null
          xml_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "purchase_invoices_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_invoices_dfe_documento_id_fkey"
            columns: ["dfe_documento_id"]
            isOneToOne: false
            referencedRelation: "dfe_documentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_invoices_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      reseller_companies: {
        Row: {
          company_id: string
          created_at: string
          id: string
          reseller_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          reseller_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          reseller_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reseller_companies_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reseller_companies_reseller_id_fkey"
            columns: ["reseller_id"]
            isOneToOne: false
            referencedRelation: "resellers"
            referencedColumns: ["id"]
          },
        ]
      }
      reseller_invoice_items: {
        Row: {
          company_id: string | null
          company_name: string
          created_at: string
          days_counted: number | null
          id: string
          invoice_id: string
          type: string
          value: number
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          company_name: string
          created_at?: string
          days_counted?: number | null
          id?: string
          invoice_id: string
          type: string
          value?: number
        }
        Update: {
          company_id?: string | null
          company_name?: string
          created_at?: string
          days_counted?: number | null
          id?: string
          invoice_id?: string
          type?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "reseller_invoice_items_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reseller_invoice_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "reseller_invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      reseller_invoices: {
        Row: {
          asaas_boleto_url: string | null
          asaas_charge_id: string | null
          asaas_env: string | null
          asaas_invoice_url: string | null
          asaas_pix_payload: string | null
          asaas_pix_qrcode: string | null
          asaas_status: string | null
          company_id: string
          created_at: string
          due_date: string
          id: string
          month: string
          paid_at: string | null
          payment_method: string | null
          reseller_id: string
          status: string
          total_value: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          asaas_boleto_url?: string | null
          asaas_charge_id?: string | null
          asaas_env?: string | null
          asaas_invoice_url?: string | null
          asaas_pix_payload?: string | null
          asaas_pix_qrcode?: string | null
          asaas_status?: string | null
          company_id: string
          created_at?: string
          due_date: string
          id?: string
          month: string
          paid_at?: string | null
          payment_method?: string | null
          reseller_id: string
          status?: string
          total_value?: number
          updated_at?: string
        }
        Update: {
          asaas_boleto_url?: string | null
          asaas_charge_id?: string | null
          asaas_env?: string | null
          asaas_invoice_url?: string | null
          asaas_pix_payload?: string | null
          asaas_pix_qrcode?: string | null
          asaas_status?: string | null
          company_id?: string
          created_at?: string
          due_date?: string
          id?: string
          month?: string
          paid_at?: string | null
          payment_method?: string | null
          reseller_id?: string
          status?: string
          total_value?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reseller_invoices_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reseller_invoices_reseller_id_fkey"
            columns: ["reseller_id"]
            isOneToOne: false
            referencedRelation: "resellers"
            referencedColumns: ["id"]
          },
        ]
      }
      reseller_settings: {
        Row: {
          activation_fee: number
          created_at: string
          id: string
          invoice_due_day: number
          monthly_fee: number
          reseller_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activation_fee?: number
          created_at?: string
          id?: string
          invoice_due_day?: number
          monthly_fee?: number
          reseller_id: string
          updated_at?: string
        }
        Update: {
          activation_fee?: number
          created_at?: string
          id?: string
          invoice_due_day?: number
          monthly_fee?: number
          reseller_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reseller_settings_reseller_id_fkey"
            columns: ["reseller_id"]
            isOneToOne: true
            referencedRelation: "resellers"
            referencedColumns: ["id"]
          },
        ]
      }
      resellers: {
        Row: {
          address_cep: string | null
          address_city: string | null
          address_neighborhood: string | null
          address_number: string | null
          address_state: string | null
          address_street: string | null
          asaas_customer_id: string | null
          cnpj: string | null
          created_at: string
          created_by: string
          email: string
          id: string
          name: string
          phone: string | null
          responsible_email: string | null
          responsible_name: string | null
          responsible_phone: string | null
          status: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          address_cep?: string | null
          address_city?: string | null
          address_neighborhood?: string | null
          address_number?: string | null
          address_state?: string | null
          address_street?: string | null
          asaas_customer_id?: string | null
          cnpj?: string | null
          created_at?: string
          created_by: string
          email: string
          id?: string
          name: string
          phone?: string | null
          responsible_email?: string | null
          responsible_name?: string | null
          responsible_phone?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          address_cep?: string | null
          address_city?: string | null
          address_neighborhood?: string | null
          address_number?: string | null
          address_state?: string | null
          address_street?: string | null
          asaas_customer_id?: string | null
          cnpj?: string | null
          created_at?: string
          created_by?: string
          email?: string
          id?: string
          name?: string
          phone?: string | null
          responsible_email?: string | null
          responsible_name?: string | null
          responsible_phone?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      sales_campaign_messages: {
        Row: {
          campaign_id: string
          company_id: string
          created_at: string
          customer_id: string | null
          customer_name: string
          customer_phone: string | null
          error_message: string | null
          id: string
          message_text: string | null
          sent_at: string | null
          status: string
          variation: string | null
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          company_id: string
          created_at?: string
          customer_id?: string | null
          customer_name: string
          customer_phone?: string | null
          error_message?: string | null
          id?: string
          message_text?: string | null
          sent_at?: string | null
          status?: string
          variation?: string | null
        }
        Update: {
          campaign_id?: string
          company_id?: string
          created_at?: string
          customer_id?: string | null
          customer_name?: string
          customer_phone?: string | null
          error_message?: string | null
          id?: string
          message_text?: string | null
          sent_at?: string | null
          status?: string
          variation?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sales_campaign_messages_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "sales_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_campaign_messages_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_campaign_messages_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_campaigns: {
        Row: {
          company_id: string
          completed_at: string | null
          created_at: string
          created_by: string
          failed_count: number
          id: string
          last_sent_at: string | null
          message_a: string
          message_b: string
          name: string
          sent_count: number
          sent_today: number
          sent_today_date: string | null
          skipped_count: number
          started_at: string | null
          status: string
          total_recipients: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          completed_at?: string | null
          created_at?: string
          created_by: string
          failed_count?: number
          id?: string
          last_sent_at?: string | null
          message_a: string
          message_b: string
          name?: string
          sent_count?: number
          sent_today?: number
          sent_today_date?: string | null
          skipped_count?: number
          started_at?: string | null
          status?: string
          total_recipients?: number
          updated_at?: string
        }
        Update: {
          company_id?: string
          completed_at?: string | null
          created_at?: string
          created_by?: string
          failed_count?: number
          id?: string
          last_sent_at?: string | null
          message_a?: string
          message_b?: string
          name?: string
          sent_count?: number
          sent_today?: number
          sent_today_date?: string | null
          skipped_count?: number
          started_at?: string | null
          status?: string
          total_recipients?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sales_campaigns_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_movements: {
        Row: {
          balance_after: number
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          notes: string | null
          product_id: string
          quantity: number
          reference_id: string | null
          reference_type: string | null
          type: string
        }
        ComputedFields: never
        Insert: {
          balance_after: number
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          product_id: string
          quantity: number
          reference_id?: string | null
          reference_type?: string | null
          type: string
        }
        Update: {
          balance_after?: number
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          product_id?: string
          quantity?: number
          reference_id?: string | null
          reference_type?: string | null
          type?: string
        }
        Relationships: []
      }
      store_settings: {
        Row: {
          company_id: string | null
          created_at: string
          id: string
          key: string
          updated_at: string
          value: string | null
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string
          id?: string
          key: string
          updated_at?: string
          value?: string | null
        }
        Update: {
          company_id?: string | null
          created_at?: string
          id?: string
          key?: string
          updated_at?: string
          value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "store_settings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      subcategories: {
        Row: {
          active: boolean
          category_id: string
          company_id: string
          created_at: string
          display_order: number | null
          id: string
          image_url: string | null
          menu_item: boolean
          name: string
          pdv_item: boolean
          print_station_id: string | null
          swappable_in_order: boolean
          waiter_item: boolean
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category_id: string
          company_id: string
          created_at?: string
          display_order?: number | null
          id?: string
          image_url?: string | null
          menu_item?: boolean
          name: string
          pdv_item?: boolean
          print_station_id?: string | null
          swappable_in_order?: boolean
          waiter_item?: boolean
        }
        Update: {
          active?: boolean
          category_id?: string
          company_id?: string
          created_at?: string
          display_order?: number | null
          id?: string
          image_url?: string | null
          menu_item?: boolean
          name?: string
          pdv_item?: boolean
          print_station_id?: string | null
          swappable_in_order?: boolean
          waiter_item?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "subcategories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subcategories_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subcategories_print_station_id_fkey"
            columns: ["print_station_id"]
            isOneToOne: false
            referencedRelation: "print_stations"
            referencedColumns: ["id"]
          },
        ]
      }
      suggestions: {
        Row: {
          admin_notes: string | null
          company_id: string
          created_at: string
          description: string
          expected_date: string | null
          id: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          company_id: string
          created_at?: string
          description: string
          expected_date?: string | null
          id?: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          admin_notes?: string | null
          company_id?: string
          created_at?: string
          description?: string
          expected_date?: string | null
          id?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "suggestions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          active: boolean
          address: string | null
          city: string | null
          company_id: string
          contact_name: string | null
          created_at: string
          document: string | null
          email: string | null
          id: string
          name: string
          neighborhood: string | null
          notes: string | null
          number: string | null
          phone: string | null
          state: string | null
          state_registration: string | null
          updated_at: string
          zip_code: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          address?: string | null
          city?: string | null
          company_id: string
          contact_name?: string | null
          created_at?: string
          document?: string | null
          email?: string | null
          id?: string
          name: string
          neighborhood?: string | null
          notes?: string | null
          number?: string | null
          phone?: string | null
          state?: string | null
          state_registration?: string | null
          updated_at?: string
          zip_code?: string | null
        }
        Update: {
          active?: boolean
          address?: string | null
          city?: string | null
          company_id?: string
          contact_name?: string | null
          created_at?: string
          document?: string | null
          email?: string | null
          id?: string
          name?: string
          neighborhood?: string | null
          notes?: string | null
          number?: string | null
          phone?: string | null
          state?: string | null
          state_registration?: string | null
          updated_at?: string
          zip_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "suppliers_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      tab_item_fraction_reservations: {
        Row: {
          amount_cents: number
          charge_id: string
          company_id: string
          created_at: string
          fraction_den: number
          fraction_num: number
          id: string
          quantity: number
          source_tab_id: string
          source_tab_item_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          charge_id: string
          company_id: string
          created_at?: string
          fraction_den: number
          fraction_num: number
          id?: string
          quantity: number
          source_tab_id: string
          source_tab_item_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          charge_id?: string
          company_id?: string
          created_at?: string
          fraction_den?: number
          fraction_num?: number
          id?: string
          quantity?: number
          source_tab_id?: string
          source_tab_item_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tab_item_fraction_reservations_charge_id_fkey"
            columns: ["charge_id"]
            isOneToOne: false
            referencedRelation: "comanda_charges"
            referencedColumns: ["id"]
          },
        ]
      }
      tab_items: {
        Row: {
          amount_cents: number | null
          created_at: string | null
          created_by: string
          fraction_den: number | null
          fraction_num: number | null
          id: string
          notes: string | null
          original_quantity: number | null
          original_total_cents: number | null
          paid: boolean
          product_id: string | null
          product_name: string
          quantity: number
          source_tab_item_id: string | null
          tab_id: string
          total_price: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          amount_cents?: number | null
          created_at?: string | null
          created_by: string
          fraction_den?: number | null
          fraction_num?: number | null
          id?: string
          notes?: string | null
          original_quantity?: number | null
          original_total_cents?: number | null
          paid?: boolean
          product_id?: string | null
          product_name: string
          quantity?: number
          source_tab_item_id?: string | null
          tab_id: string
          total_price: number
          unit_price: number
        }
        Update: {
          amount_cents?: number | null
          created_at?: string | null
          created_by?: string
          fraction_den?: number | null
          fraction_num?: number | null
          id?: string
          notes?: string | null
          original_quantity?: number | null
          original_total_cents?: number | null
          paid?: boolean
          product_id?: string | null
          product_name?: string
          quantity?: number
          source_tab_item_id?: string | null
          tab_id?: string
          total_price?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "tab_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tab_items_tab_id_fkey"
            columns: ["tab_id"]
            isOneToOne: false
            referencedRelation: "tabs"
            referencedColumns: ["id"]
          },
        ]
      }
      table_removal_logs: {
        Row: {
          company_id: string
          created_at: string
          id: string
          reason: string
          removed_by: string | null
          removed_by_name: string | null
          table_capacity: number | null
          table_number: number
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          reason: string
          removed_by?: string | null
          removed_by_name?: string | null
          table_capacity?: number | null
          table_number: number
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          reason?: string
          removed_by?: string | null
          removed_by_name?: string | null
          table_capacity?: number | null
          table_number?: number
        }
        Relationships: []
      }
      tables: {
        Row: {
          capacity: number | null
          company_id: string
          created_at: string | null
          id: string
          number: number
          status: Database["public"]["Enums"]["table_status"]
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          capacity?: number | null
          company_id: string
          created_at?: string | null
          id?: string
          number: number
          status?: Database["public"]["Enums"]["table_status"]
          updated_at?: string | null
        }
        Update: {
          capacity?: number | null
          company_id?: string
          created_at?: string | null
          id?: string
          number?: number
          status?: Database["public"]["Enums"]["table_status"]
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tables_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      tabs: {
        Row: {
          closed_at: string | null
          comanda_number: number | null
          company_id: string
          created_at: string | null
          created_by: string
          customer_name: string | null
          id: string
          notes: string | null
          status: string
          tab_number: number
          table_id: string | null
          transfer_log: NonNullable<Json>
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          comanda_number?: number | null
          company_id: string
          created_at?: string | null
          created_by: string
          customer_name?: string | null
          id?: string
          notes?: string | null
          status?: string
          tab_number: number
          table_id?: string | null
          transfer_log?: NonNullable<Json>
          updated_at?: string | null
        }
        Update: {
          closed_at?: string | null
          comanda_number?: number | null
          company_id?: string
          created_at?: string | null
          created_by?: string
          customer_name?: string | null
          id?: string
          notes?: string | null
          status?: string
          tab_number?: number
          table_id?: string | null
          transfer_log?: NonNullable<Json>
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tabs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tabs_table_id_fkey"
            columns: ["table_id"]
            isOneToOne: false
            referencedRelation: "tables"
            referencedColumns: ["id"]
          },
        ]
      }
      tax_rules: {
        Row: {
          active: boolean
          cest: string | null
          cfop: string
          cofins_aliquot: number
          cofins_cst: string
          company_id: string
          created_at: string
          csosn: string
          description: string | null
          icms_aliquot: number
          icms_origin: string
          id: string
          ipi_aliquot: number
          ipi_cst: string
          name: string
          ncm: string
          pis_aliquot: number
          pis_cst: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          cest?: string | null
          cfop: string
          cofins_aliquot?: number
          cofins_cst?: string
          company_id: string
          created_at?: string
          csosn: string
          description?: string | null
          icms_aliquot?: number
          icms_origin?: string
          id?: string
          ipi_aliquot?: number
          ipi_cst?: string
          name: string
          ncm: string
          pis_aliquot?: number
          pis_cst?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          cest?: string | null
          cfop?: string
          cofins_aliquot?: number
          cofins_cst?: string
          company_id?: string
          created_at?: string
          csosn?: string
          description?: string | null
          icms_aliquot?: number
          icms_origin?: string
          id?: string
          ipi_aliquot?: number
          ipi_cst?: string
          name?: string
          ncm?: string
          pis_aliquot?: number
          pis_cst?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tax_rules_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      tef_webservice_logs: {
        Row: {
          action: string
          approved: boolean | null
          autorizacao: string | null
          bandeira: string | null
          cnpj: string | null
          company_id: string | null
          created_at: string
          duration_ms: number | null
          error_message: string | null
          http_status: number | null
          id: string
          identifier: string | null
          intended_modality: string | null
          nsu: string | null
          parsed_response: Json | null
          pdv: string | null
          request_payload: Json | null
          response_payload: Json | null
          success: boolean | null
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          action: string
          approved?: boolean | null
          autorizacao?: string | null
          bandeira?: string | null
          cnpj?: string | null
          company_id?: string | null
          created_at?: string
          duration_ms?: number | null
          error_message?: string | null
          http_status?: number | null
          id?: string
          identifier?: string | null
          intended_modality?: string | null
          nsu?: string | null
          parsed_response?: Json | null
          pdv?: string | null
          request_payload?: Json | null
          response_payload?: Json | null
          success?: boolean | null
          valor?: number | null
        }
        Update: {
          action?: string
          approved?: boolean | null
          autorizacao?: string | null
          bandeira?: string | null
          cnpj?: string | null
          company_id?: string | null
          created_at?: string
          duration_ms?: number | null
          error_message?: string | null
          http_status?: number | null
          id?: string
          identifier?: string | null
          intended_modality?: string | null
          nsu?: string | null
          parsed_response?: Json | null
          pdv?: string | null
          request_payload?: Json | null
          response_payload?: Json | null
          success?: boolean | null
          valor?: number | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      waiters: {
        Row: {
          active: boolean | null
          company_id: string
          cpf: string | null
          created_at: string | null
          id: string
          name: string
          phone: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          company_id: string
          cpf?: string | null
          created_at?: string | null
          id?: string
          name: string
          phone?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          active?: boolean | null
          company_id?: string
          cpf?: string | null
          created_at?: string | null
          id?: string
          name?: string
          phone?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "waiters_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_auto_reply_locks: {
        Row: {
          company_id: string
          created_at: string
          id: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          phone: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          phone?: string
        }
        Relationships: []
      }
      whatsapp_instances: {
        Row: {
          company_id: string
          created_at: string
          id: string
          instance_id: string | null
          instance_name: string
          phone_number: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          instance_id?: string | null
          instance_name: string
          phone_number?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          instance_id?: string | null
          instance_name?: string
          phone_number?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_instances_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_messages: {
        Row: {
          company_id: string
          created_at: string
          id: string
          message: string
          order_id: string | null
          phone: string
          status: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          message: string
          order_id?: string | null
          phone: string
          status?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          message?: string
          order_id?: string | null
          phone?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_messages_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_messages_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_recovery: {
        Row: {
          attempts: number
          checked_at: string
          company_id: string
          detail: string | null
          instance_name: string
          last_restart_at: string | null
          lease_token: string | null
          lease_until: string | null
          next_restart_at: string
          phase: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          checked_at?: string
          company_id: string
          detail?: string | null
          instance_name: string
          last_restart_at?: string | null
          lease_token?: string | null
          lease_until?: string | null
          next_restart_at?: string
          phase?: string
        }
        Update: {
          attempts?: number
          checked_at?: string
          company_id?: string
          detail?: string | null
          instance_name?: string
          last_restart_at?: string | null
          lease_token?: string | null
          lease_until?: string | null
          next_restart_at?: string
          phase?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_recovery_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_recovery_gate: {
        Row: {
          id: boolean
          lease_token: string | null
          lease_until: string | null
          next_allowed_at: string
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          lease_token?: string | null
          lease_until?: string | null
          next_allowed_at?: string
        }
        Update: {
          id?: boolean
          lease_token?: string | null
          lease_until?: string | null
          next_allowed_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      _comanda_guard: { Args: { _company_id: string }; Returns: undefined }
      apply_stock_movement: {
        Args: {
          _notes?: string
          _product_id: string
          _qty: number
          _reference_id?: string
          _reference_type?: string
          _type: string
        }
        Returns: number
      }
      assign_unique_subdomain: {
        Args: { _company_id: string; _name: string }
        Returns: string
      }
      bon_appetit_menu_print_routing: {
        Args: { _company_id: string }
        Returns: Json
      }
      cancel_comanda_charge: {
        Args: { _charge_id: string }
        Returns: undefined
      }
      cancel_fraction_reservation: {
        Args: { _reservation_id: string }
        Returns: undefined
      }
      cleanup_old_whatsapp_messages: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      close_inventory_count: { Args: { _count_id: string }; Returns: Json }
      comanda_cards_active: { Args: { _company_id: string }; Returns: boolean }
      comanda_cards_allowed: { Args: { _company_id: string }; Returns: boolean }
      create_comanda_charge: {
        Args: { _company_id: string; _tab_ids: string[] }
        Returns: string
      }
      ensure_credit_receipt_tax_rule: {
        Args: { _company_id: string }
        Returns: string
      }
      expire_comanda_charges: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      finalize_comanda_charge: {
        Args: { _charge_id: string; _sale_id: string }
        Returns: Json
      }
      florist_can_manage: { Args: { _company: string }; Returns: boolean }
      florist_claim_notice: {
        Args: { _company: string; _order: string }
        Returns: Json
      }
      florist_finish_notice: {
        Args: { _detail?: string; _id: string; _status: string; _token: string }
        Returns: undefined
      }
      florist_transition: {
        Args: {
          _company: string
          _order: string
          _stage?: string
          _target?: string
        }
        Returns: Json
      }
      generate_clean_subdomain: { Args: { _input: string }; Returns: string }
      generate_company_serial: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      generate_internal_ean13: {
        Args: { _company_id: string }
        Returns: string
      }
      get_menu_print_routing: { Args: { _company_id: string }; Returns: Json }
      get_next_daily_order_number: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      get_reseller_id: { Args: { _user_id: string }; Returns: string }
      get_user_company_id: { Args: { _user_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      import_purchase_invoice: {
        Args: {
          _company_id: string
          _dfe_id: string
          _header: Json
          _items: Json
          _supplier_id: string
          _xml_path: string
        }
        Returns: string
      }
      is_company_module_enabled: {
        Args: { _company_id: string; _module_name: string }
        Returns: boolean
      }
      is_company_suspended: { Args: { _company_id: string }; Returns: boolean }
      is_reserved_subdomain: { Args: { _subdomain: string }; Returns: boolean }
      next_finance_document_number: {
        Args: {
          _company_id: string
          _installment?: number
          _prefix: string
          _total?: number
        }
        Returns: string
      }
      open_inventory_count: {
        Args: {
          _category?: string
          _company_id: string
          _notes?: string
          _product_ids?: string[]
          _scope?: string
        }
        Returns: string
      }
      process_overdue_invoices: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      reserve_tab_fraction: {
        Args: {
          _charge_id: string
          _den: number
          _num: number
          _source_item_id: string
        }
        Returns: Json
      }
      set_company_segment: {
        Args: { _company_id: string; _segment: string }
        Returns: string
      }
      sync_pdv_sale_counters: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      user_belongs_to_company: {
        Args: { _company_id: string; _user_id: string }
        Returns: boolean
      }
      whatsapp_claim_restart: {
        Args: { _company: string; _manual?: boolean; _name: string }
        Returns: string
      }
      whatsapp_finish_restart: {
        Args: { _detail: string; _name: string; _open: boolean; _token: string }
        Returns: undefined
      }
      whatsapp_next_restart: {
        Args: { _after: string; _name: string }
        Returns: string
      }
      whatsapp_observe_connection: {
        Args: {
          _company: string
          _logged_out?: boolean
          _name: string
          _state: string
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role:
        | "super_admin"
        | "reseller"
        | "company_admin"
        | "company_user"
        | "waiter"
      order_status: "pending" | "preparing" | "ready" | "delivered" | "canceled"
      table_status: "available" | "occupied" | "reserved"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: [
        "super_admin",
        "reseller",
        "company_admin",
        "company_user",
        "waiter",
      ],
      order_status: ["pending", "preparing", "ready", "delivered", "canceled"],
      table_status: ["available", "occupied", "reserved"],
    },
  },
} as const
