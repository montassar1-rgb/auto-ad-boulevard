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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      advertising_placements: {
        Row: {
          ad_slot: string
          alt_text: string
          enabled: boolean
          image_url: string
          placement: string
          provider: string
          target_url: string
        }
        ComputedFields: never
        Insert: {
          ad_slot?: string
          alt_text?: string
          enabled?: boolean
          image_url?: string
          placement: string
          provider?: string
          target_url?: string
        }
        Update: {
          ad_slot?: string
          alt_text?: string
          enabled?: boolean
          image_url?: string
          placement?: string
          provider?: string
          target_url?: string
        }
        Relationships: []
      }
      advertising_settings: {
        Row: {
          consent_published: boolean
          google_analytics_id: string | null
          id: boolean
          publisher_id: string
        }
        ComputedFields: never
        Insert: {
          consent_published?: boolean
          google_analytics_id?: string | null
          id?: boolean
          publisher_id?: string
        }
        Update: {
          consent_published?: boolean
          google_analytics_id?: string | null
          id?: boolean
          publisher_id?: string
        }
        Relationships: []
      }
      approved_professionals: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "approved_professionals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      audi_catalog_import_staging: {
        Row: {
          payload: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          payload: NonNullable<Json>
        }
        Update: {
          payload?: NonNullable<Json>
        }
        Relationships: []
      }
      blog_categories: {
        Row: {
          created_at: string
          description: string
          meta_title: string
          name: string
          position: number
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          meta_title?: string
          name: string
          position?: number
          slug: string
        }
        Update: {
          created_at?: string
          description?: string
          meta_title?: string
          name?: string
          position?: number
          slug?: string
        }
        Relationships: []
      }
      blog_posts: {
        Row: {
          author_id: string | null
          category: string
          content: string
          cover_alt: string
          cover_url: string
          excerpt: string
          id: string
          meta_description: string
          meta_title: string
          published_at: string
          slug: string
          title: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          category: string
          content: string
          cover_alt?: string
          cover_url?: string
          excerpt: string
          id?: string
          meta_description?: string
          meta_title?: string
          published_at?: string
          slug: string
          title: string
          updated_at?: string | null
        }
        Update: {
          author_id?: string | null
          category?: string
          content?: string
          cover_alt?: string
          cover_url?: string
          excerpt?: string
          id?: string
          meta_description?: string
          meta_title?: string
          published_at?: string
          slug?: string
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "blog_posts_category_fkey"
            columns: ["category"]
            isOneToOne: false
            referencedRelation: "blog_categories"
            referencedColumns: ["slug"]
          },
        ]
      }
      charging_station_import: {
        Row: {
          address: string
          charging_details: string
          delegation: string
          maps_url: string
          name: string
          note: string
          operator_name: string
          region: string
          source_id: string
          source_url: string
          tariff: string
        }
        ComputedFields: never
        Insert: {
          address: string
          charging_details: string
          delegation: string
          maps_url: string
          name: string
          note: string
          operator_name: string
          region: string
          source_id: string
          source_url: string
          tariff: string
        }
        Update: {
          address?: string
          charging_details?: string
          delegation?: string
          maps_url?: string
          name?: string
          note?: string
          operator_name?: string
          region?: string
          source_id?: string
          source_url?: string
          tariff?: string
        }
        Relationships: []
      }
      charging_stations: {
        Row: {
          address: string
          charging_details: string
          created_at: string
          delegation: string
          id: string
          maps_url: string
          name: string
          note: string
          operator_name: string
          region: string
          search_text: string | null
          source_id: string | null
          source_url: string
          tariff: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          charging_details?: string
          created_at?: string
          delegation?: string
          id?: string
          maps_url: string
          name: string
          note?: string
          operator_name?: string
          region: string
          search_text?: never
          source_id?: string | null
          source_url?: string
          tariff?: string
        }
        Update: {
          address?: string
          charging_details?: string
          created_at?: string
          delegation?: string
          id?: string
          maps_url?: string
          name?: string
          note?: string
          operator_name?: string
          region?: string
          search_text?: never
          source_id?: string | null
          source_url?: string
          tariff?: string
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string
          handled: boolean
          id: string
          message: string
          name: string
          subject: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          handled?: boolean
          id?: string
          message: string
          name: string
          subject: string
        }
        Update: {
          created_at?: string
          email?: string
          handled?: boolean
          id?: string
          message?: string
          name?: string
          subject?: string
        }
        Relationships: []
      }
      conversations: {
        Row: {
          buyer_id: string
          buyer_name: string
          created_at: string
          id: string
          listing_id: string | null
          listing_title: string
          seller_id: string
          seller_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          buyer_id: string
          buyer_name: string
          created_at?: string
          id?: string
          listing_id?: string | null
          listing_title: string
          seller_id: string
          seller_name: string
          updated_at?: string
        }
        Update: {
          buyer_id?: string
          buyer_name?: string
          created_at?: string
          id?: string
          listing_id?: string | null
          listing_title?: string
          seller_id?: string
          seller_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      dealerships: {
        Row: {
          name: string
        }
        ComputedFields: never
        Insert: {
          name: string
        }
        Update: {
          name?: string
        }
        Relationships: []
      }
      favorites: {
        Row: {
          created_at: string
          listing_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          listing_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          listing_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_promotion_requests: {
        Row: {
          created_at: string
          id: string
          kind: string
          listing_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: string
          listing_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          listing_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_promotion_requests_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_reports: {
        Row: {
          created_at: string
          details: string
          id: string
          listing_id: string
          reason: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string
          id?: string
          listing_id: string
          reason: string
          user_id?: string
        }
        Update: {
          created_at?: string
          details?: string
          id?: string
          listing_id?: string
          reason?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_reports_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_statistics: {
        Row: {
          listing_id: string
          message_clicks: number
          phone_clicks: number
          views: number
        }
        ComputedFields: never
        Insert: {
          listing_id: string
          message_clicks?: number
          phone_clicks?: number
          views?: number
        }
        Update: {
          listing_id?: string
          message_clicks?: number
          phone_clicks?: number
          views?: number
        }
        Relationships: [
          {
            foreignKeyName: "listing_statistics_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: true
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listings: {
        Row: {
          battery: string | null
          body_type: string | null
          brand: string
          city: string
          color: string | null
          condition: string
          created_at: string
          currency: string
          delegation: string | null
          description: string
          engine_cc: number | null
          featured_until: string | null
          fiscal_hp: number | null
          fuel: string
          gearbox: string
          id: string
          images: string[]
          mileage: number
          model: string
          origin_country: string | null
          phone: string
          phone_visible: boolean
          price: number
          recharge_ac: string | null
          recharge_dc: string | null
          ref: number
          seller_name: string
          seller_type: string
          status: string
          title: string
          urgent_until: string | null
          user_id: string
          year: number
        }
        ComputedFields: never
        Insert: {
          battery?: string | null
          body_type?: string | null
          brand: string
          city: string
          color?: string | null
          condition?: string
          created_at?: string
          currency?: string
          delegation?: string | null
          description?: string
          engine_cc?: number | null
          featured_until?: string | null
          fiscal_hp?: number | null
          fuel: string
          gearbox: string
          id?: string
          images?: string[]
          mileage: number
          model: string
          origin_country?: string | null
          phone: string
          phone_visible?: boolean
          price: number
          recharge_ac?: string | null
          recharge_dc?: string | null
          ref?: never
          seller_name: string
          seller_type: string
          status?: string
          title: string
          urgent_until?: string | null
          user_id: string
          year: number
        }
        Update: {
          battery?: string | null
          body_type?: string | null
          brand?: string
          city?: string
          color?: string | null
          condition?: string
          created_at?: string
          currency?: string
          delegation?: string | null
          description?: string
          engine_cc?: number | null
          featured_until?: string | null
          fiscal_hp?: number | null
          fuel?: string
          gearbox?: string
          id?: string
          images?: string[]
          mileage?: number
          model?: string
          origin_country?: string | null
          phone?: string
          phone_visible?: boolean
          price?: number
          recharge_ac?: string | null
          recharge_dc?: string | null
          ref?: never
          seller_name?: string
          seller_type?: string
          status?: string
          title?: string
          urgent_until?: string | null
          user_id?: string
          year?: number
        }
        Relationships: []
      }
      messages: {
        Row: {
          body: string
          conversation_id: string
          created_at: string
          id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          conversation_id: string
          created_at?: string
          id?: string
          sender_id: string
        }
        Update: {
          body?: string
          conversation_id?: string
          created_at?: string
          id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      mobile_app_links: {
        Row: {
          android_url: string
          facebook_url: string
          id: boolean
          instagram_url: string
          ios_url: string
          tiktok_url: string
        }
        ComputedFields: never
        Insert: {
          android_url?: string
          facebook_url?: string
          id?: boolean
          instagram_url?: string
          ios_url?: string
          tiktok_url?: string
        }
        Update: {
          android_url?: string
          facebook_url?: string
          id?: boolean
          instagram_url?: string
          ios_url?: string
          tiktok_url?: string
        }
        Relationships: []
      }
      new_car_review_reports: {
        Row: {
          created_at: string
          id: string
          review_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          review_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          review_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "new_car_review_reports_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "new_car_reviews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "new_car_review_reports_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      new_car_reviews: {
        Row: {
          author_name: string
          author_type: string
          body: string
          car_id: string
          created_at: string
          id: string
          parent_id: string | null
          rating: number
          updated_at: string
          user_id: string
          version_id: string | null
        }
        ComputedFields: never
        Insert: {
          author_name?: string
          author_type?: string
          body: string
          car_id: string
          created_at?: string
          id?: string
          parent_id?: string | null
          rating?: number
          updated_at?: string
          user_id: string
          version_id?: string | null
        }
        Update: {
          author_name?: string
          author_type?: string
          body?: string
          car_id?: string
          created_at?: string
          id?: string
          parent_id?: string | null
          rating?: number
          updated_at?: string
          user_id?: string
          version_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "new_car_reviews_car_id_fkey"
            columns: ["car_id"]
            isOneToOne: false
            referencedRelation: "new_cars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "new_car_reviews_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "new_car_reviews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "new_car_reviews_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "new_car_reviews_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "new_car_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      new_car_versions: {
        Row: {
          car_id: string
          created_at: string
          equipment: NonNullable<Json>
          gallery_images: string[]
          id: string
          image_url: string
          name: string
          price: number
          slug: string
          source_checked_at: string | null
          source_url: string | null
          specs: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          car_id: string
          created_at?: string
          equipment?: NonNullable<Json>
          gallery_images?: string[]
          id?: string
          image_url?: string
          name: string
          price: number
          slug: string
          source_checked_at?: string | null
          source_url?: string | null
          specs?: NonNullable<Json>
        }
        Update: {
          car_id?: string
          created_at?: string
          equipment?: NonNullable<Json>
          gallery_images?: string[]
          id?: string
          image_url?: string
          name?: string
          price?: number
          slug?: string
          source_checked_at?: string | null
          source_url?: string | null
          specs?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "new_car_versions_car_id_fkey"
            columns: ["car_id"]
            isOneToOne: false
            referencedRelation: "new_cars"
            referencedColumns: ["id"]
          },
        ]
      }
      new_cars: {
        Row: {
          body_type: string
          brand: string
          created_at: string
          dealer_name: string | null
          description: string
          engine: string
          fuel: string
          gallery_images: string[]
          gearbox: string
          id: string
          image_url: string
          model: string
          power_hp: number | null
          price_from: number
          slug: string
          source_checked_at: string | null
          source_url: string | null
          versions: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          body_type: string
          brand: string
          created_at?: string
          dealer_name?: string | null
          description?: string
          engine?: string
          fuel: string
          gallery_images?: string[]
          gearbox: string
          id?: string
          image_url?: string
          model: string
          power_hp?: number | null
          price_from: number
          slug: string
          source_checked_at?: string | null
          source_url?: string | null
          versions?: NonNullable<Json>
        }
        Update: {
          body_type?: string
          brand?: string
          created_at?: string
          dealer_name?: string | null
          description?: string
          engine?: string
          fuel?: string
          gallery_images?: string[]
          gearbox?: string
          id?: string
          image_url?: string
          model?: string
          power_hp?: number | null
          price_from?: number
          slug?: string
          source_checked_at?: string | null
          source_url?: string | null
          versions?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "new_cars_dealer_name_fkey"
            columns: ["dealer_name"]
            isOneToOne: false
            referencedRelation: "dealerships"
            referencedColumns: ["name"]
          },
        ]
      }
      part_categories: {
        Row: {
          label: string
          parent: string | null
          position: number
          value: string
        }
        ComputedFields: never
        Insert: {
          label: string
          parent?: string | null
          position?: number
          value: string
        }
        Update: {
          label?: string
          parent?: string | null
          position?: number
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "part_categories_parent_fkey"
            columns: ["parent"]
            isOneToOne: false
            referencedRelation: "part_categories"
            referencedColumns: ["value"]
          },
        ]
      }
      part_favorites: {
        Row: {
          created_at: string
          part_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          part_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          part_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "part_favorites_part_id_fkey"
            columns: ["part_id"]
            isOneToOne: false
            referencedRelation: "part_listings"
            referencedColumns: ["id"]
          },
        ]
      }
      part_listings: {
        Row: {
          brand: string
          category: string
          city: string
          condition: string
          created_at: string
          delegation: string | null
          description: string
          engine: string
          id: string
          images: string[]
          model: string
          phone: string
          price: number | null
          reference: string
          seller_name: string
          seller_type: string
          status: string
          subcategory: string
          title: string
          user_id: string
          vin: string
          year: number | null
        }
        ComputedFields: never
        Insert: {
          brand?: string
          category: string
          city: string
          condition: string
          created_at?: string
          delegation?: string | null
          description: string
          engine?: string
          id?: string
          images?: string[]
          model?: string
          phone: string
          price?: number | null
          reference?: string
          seller_name?: string
          seller_type?: string
          status?: string
          subcategory: string
          title: string
          user_id: string
          vin?: string
          year?: number | null
        }
        Update: {
          brand?: string
          category?: string
          city?: string
          condition?: string
          created_at?: string
          delegation?: string | null
          description?: string
          engine?: string
          id?: string
          images?: string[]
          model?: string
          phone?: string
          price?: number | null
          reference?: string
          seller_name?: string
          seller_type?: string
          status?: string
          subcategory?: string
          title?: string
          user_id?: string
          vin?: string
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "part_listings_category_fkey"
            columns: ["category"]
            isOneToOne: false
            referencedRelation: "part_categories"
            referencedColumns: ["value"]
          },
          {
            foreignKeyName: "part_listings_subcategory_fkey"
            columns: ["subcategory"]
            isOneToOne: false
            referencedRelation: "part_categories"
            referencedColumns: ["value"]
          },
          {
            foreignKeyName: "part_listings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_type: string
          city: string
          country: string | null
          created_at: string
          directory_visible: boolean
          display_name: string
          full_address: string
          id: string
          logo_path: string
          opening_hours: NonNullable<Json>
          phone: string
        }
        ComputedFields: never
        Insert: {
          account_type: string
          city: string
          country?: string | null
          created_at?: string
          directory_visible?: boolean
          display_name: string
          full_address?: string
          id: string
          logo_path?: string
          opening_hours?: NonNullable<Json>
          phone: string
        }
        Update: {
          account_type?: string
          city?: string
          country?: string | null
          created_at?: string
          directory_visible?: boolean
          display_name?: string
          full_address?: string
          id?: string
          logo_path?: string
          opening_hours?: NonNullable<Json>
          phone?: string
        }
        Relationships: []
      }
      saved_searches: {
        Row: {
          created_at: string
          criteria: NonNullable<Json>
          id: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criteria: NonNullable<Json>
          id?: string
          name: string
          user_id?: string
        }
        Update: {
          created_at?: string
          criteria?: NonNullable<Json>
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      search_alerts: {
        Row: {
          created_at: string
          id: string
          listing_id: string
          read_at: string | null
          saved_search_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          listing_id: string
          read_at?: string | null
          saved_search_id: string
        }
        Update: {
          created_at?: string
          id?: string
          listing_id?: string
          read_at?: string | null
          saved_search_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "search_alerts_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "search_alerts_saved_search_id_fkey"
            columns: ["saved_search_id"]
            isOneToOne: false
            referencedRelation: "saved_searches"
            referencedColumns: ["id"]
          },
        ]
      }
      service_categories: {
        Row: {
          created_at: string
          description: string
          label: string
          position: number
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          label: string
          position?: number
          value: string
        }
        Update: {
          created_at?: string
          description?: string
          label?: string
          position?: number
          value?: string
        }
        Relationships: []
      }
      service_listings: {
        Row: {
          address: string
          category: string
          city: string
          created_at: string
          delegation: string | null
          description: string
          id: string
          images: string[]
          phone: string
          provider_hours: NonNullable<Json>
          provider_logo_path: string
          provider_name: string
          provider_type: string
          status: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          category: string
          city: string
          created_at?: string
          delegation?: string | null
          description: string
          id?: string
          images?: string[]
          phone: string
          provider_hours?: NonNullable<Json>
          provider_logo_path?: string
          provider_name?: string
          provider_type?: string
          status?: string
          title: string
          user_id: string
        }
        Update: {
          address?: string
          category?: string
          city?: string
          created_at?: string
          delegation?: string | null
          description?: string
          id?: string
          images?: string[]
          phone?: string
          provider_hours?: NonNullable<Json>
          provider_logo_path?: string
          provider_name?: string
          provider_type?: string
          status?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_listings_category_fkey"
            columns: ["category"]
            isOneToOne: false
            referencedRelation: "service_categories"
            referencedColumns: ["value"]
          },
          {
            foreignKeyName: "service_listings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      suspended_accounts: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "suspended_accounts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_account_logo: { Args: { _user_id: string }; Returns: string }
      admin_account_phone: { Args: { _user_id: string }; Returns: string }
      admin_delete_account_data: {
        Args: { _user_id: string }
        Returns: undefined
      }
      admin_list_accounts: {
        Args: { _search?: string; _type?: string }
        Returns: {
          account_type: string
          approved: boolean
          city: string
          created_at: string
          display_name: string
          email: string
          id: string
          listings_count: number
          phone: string
          suspended: boolean
        }[]
      }
      admin_set_account_logo: {
        Args: { _path: string; _user_id: string }
        Returns: string
      }
      admin_set_listing_promotion: {
        Args: { _days: number; _kind: string; _listing_id: string }
        Returns: undefined
      }
      admin_update_account: {
        Args: {
          _account_type?: string
          _city: string
          _country?: string
          _display_name: string
          _phone: string
          _user_id: string
        }
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      listing_matches_saved_search: {
        Args: {
          c: Json
          l: Omit<
            Database["public"]["Tables"]["listings"]["Row"],
            Database["public"]["Tables"]["listings"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      new_car_review_summary: {
        Args: { _car_id: string; _version_id?: string }
        Returns: {
          average: number
          total: number
        }[]
      }
      public_professional_logo: { Args: { _path: string }; Returns: boolean }
      public_professionals: {
        Args: {
          _city?: string
          _id?: string
          _offset?: number
          _search?: string
        }
        Returns: {
          city: string
          display_name: string
          full_address: string
          id: string
          listings_count: number
          logo_path: string
          phone: string
          total_count: number
        }[]
      }
      record_listing_interaction: {
        Args: { _kind: string; _listing_id: string }
        Returns: undefined
      }
      start_listing_conversation: {
        Args: { _listing_id: string }
        Returns: string
      }
      valid_opening_hours: { Args: { _h: Json }; Returns: boolean }
    }
    Enums: {
      app_role: "admin"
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
      app_role: ["admin"],
    },
  },
} as const
